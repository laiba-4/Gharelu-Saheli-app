import { useState, useRef, useEffect, useCallback } from 'react';
import { Mic, MicOff, Volume2, CheckCircle2, Send } from 'lucide-react';
import {
  CategoryId,
  CurrencyCode,
  Expense,
  LanguageCode,
  PaymentMethod,
} from '../types/budget';
import { getCategoryLabel } from '../data/categories';
import { t } from '../data/i18n';
import {
  formatMoney,
  formatMonthLabel,
  getDefaultDateForMonth,
} from '../utils/formatters';

interface VoiceSaheliViewProps {
  language: LanguageCode;
  currency: CurrencyCode;
  selectedMonth: string;
  monthExpenses: Expense[];
  monthlyBudget: number;
  onVoiceRecordExpense: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
}

interface TranscriptEntry {
  id: string;
  speaker: 'user' | 'assistant' | 'system';
  text: string;
}

function floatTo16BitPcmBase64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const samples = new Float32Array(new ArrayBuffer((bytes.length / 2) * 4));
  for (let i = 0; i < samples.length; i++) {
    samples[i] = view.getInt16(i * 2, true) / 32768;
  }
  return samples;
}

const VALID_CATEGORIES: CategoryId[] = [
  'food',
  'rent',
  'utilities',
  'shopping',
  'savings',
  'domestic_help',
  'health',
  'education',
  'family_misc',
];

export function VoiceSaheliView({
  language,
  currency,
  selectedMonth,
  monthExpenses,
  monthlyBudget,
  onVoiceRecordExpense,
}: VoiceSaheliViewProps) {
  const [status, setStatus] = useState<'idle' | 'connecting' | 'live'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [lastLoggedTitle, setLastLoggedTitle] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [quickPrompt, setQuickPrompt] = useState('');

  // Mutable refs for audio callbacks (avoid stale closures in onaudioprocess)
  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const isLiveRef = useRef(false);
  const onRecordRef = useRef(onVoiceRecordExpense);
  const selectedMonthRef = useRef(selectedMonth);
  const languageRef = useRef(language);

  useEffect(() => {
    onRecordRef.current = onVoiceRecordExpense;
  }, [onVoiceRecordExpense]);

  useEffect(() => {
    selectedMonthRef.current = selectedMonth;
  }, [selectedMonth]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const stopPlaybackQueue = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, []);

  const scheduleOutputAudio = useCallback((base64Audio: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      void outCtx.resume();
    }

    const float32 = base64PcmToFloat32(base64Audio);
    const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    const startAt = Math.max(now + 0.02, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;

    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter(
        (s) => s !== source
      );
    };
  }, []);

  const appendTranscript = useCallback(
    (speaker: 'user' | 'assistant' | 'system', chunk: string) => {
      const clean = chunk.trim();
      if (!clean) return;
      setTranscripts((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.speaker === speaker && speaker !== 'system') {
          return [
            ...prev.slice(0, -1),
            { ...last, text: `${last.text} ${clean}`.trim() },
          ];
        }
        return [
          ...prev,
          { id: `${Date.now()}-${Math.random()}`, speaker, text: clean },
        ];
      });
    },
    []
  );

  const stopConversation = useCallback(() => {
    isLiveRef.current = false;
    setStatus('idle');
    setMicLevel(0);

    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close();
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, [stopPlaybackQueue]);

  useEffect(() => {
    return () => {
      stopConversation();
    };
  }, [stopConversation]);

  const buildBudgetContext = useCallback(() => {
    const spent = monthExpenses.reduce((s, e) => s + e.amount, 0);
    const remaining = monthlyBudget - spent;
    const catTotals = new Map<CategoryId, number>();
    for (const e of monthExpenses) {
      catTotals.set(e.category, (catTotals.get(e.category) ?? 0) + e.amount);
    }
    const breakdown = Array.from(catTotals.entries())
      .map(([cat, amt]) => `${cat}: ${currency} ${amt}`)
      .join(', ');

    return `Month: ${formatMonthLabel(selectedMonth, 'en')}. Monthly Budget: ${currency} ${monthlyBudget}. Total Spent: ${currency} ${spent}. Remaining: ${currency} ${remaining}. Category breakdown: ${breakdown || 'none yet'}.`;
  }, [monthExpenses, monthlyBudget, selectedMonth, currency]);

  const startConversation = async () => {
    setErrorMsg('');
    setLastLoggedTitle('');
    setStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'init',
            language: languageRef.current,
            context: buildBudgetContext(),
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            type?: string;
            data?: string;
            text?: string;
            message?: string;
            expense?: {
              title: string;
              amount: number;
              category: string;
              paymentMethod: PaymentMethod;
              date?: string;
              note?: string;
            };
          };

          if (msg.type === 'ready') {
            isLiveRef.current = true;
            setStatus('live');

            // Start streaming 16kHz PCM mic audio once Gemini Live is ready
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (
                !isLiveRef.current ||
                !wsRef.current ||
                wsRef.current.readyState !== WebSocket.OPEN
              ) {
                return;
              }
              const channel = e.inputBuffer.getChannelData(0);
              let sumSq = 0;
              for (let i = 0; i < channel.length; i++) {
                sumSq += channel[i] * channel[i];
              }
              const rms = Math.sqrt(sumSq / channel.length);
              setMicLevel(Math.min(100, Math.round(rms * 350)));

              const base64 = floatTo16BitPcmBase64(channel);
              wsRef.current.send(JSON.stringify({ audio: base64 }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
            return;
          }

          if (msg.type === 'audio' && msg.data) {
            scheduleOutputAudio(msg.data);
            return;
          }

          if (msg.type === 'interrupted') {
            stopPlaybackQueue();
            return;
          }

          if (msg.type === 'inputTranscript' && msg.text) {
            appendTranscript('user', msg.text);
            return;
          }

          if (msg.type === 'outputTranscript' && msg.text) {
            appendTranscript('assistant', msg.text);
            return;
          }

          if (msg.type === 'tool_expense' && msg.expense) {
            const cat = VALID_CATEGORIES.includes(
              msg.expense.category as CategoryId
            )
              ? (msg.expense.category as CategoryId)
              : 'food';
            const date =
              msg.expense.date || getDefaultDateForMonth(selectedMonthRef.current);

            onRecordRef.current({
              title: msg.expense.title,
              amount: msg.expense.amount,
              category: cat,
              paymentMethod: msg.expense.paymentMethod || 'cash',
              date,
              note: msg.expense.note,
            });

            const summaryStr = `${msg.expense.title} — ${formatMoney(msg.expense.amount, currency)} (${getCategoryLabel(cat, languageRef.current)})`;
            setLastLoggedTitle(summaryStr);
            appendTranscript('system', summaryStr);
            return;
          }

          if (msg.type === 'error') {
            setErrorMsg(msg.message || 'Voice session error.');
            stopConversation();
            return;
          }

          if (msg.type === 'closed') {
            stopConversation();
          }
        } catch (err) {
          console.error('Error parsing Live WS message:', err);
        }
      };

      ws.onerror = () => {
        setErrorMsg(
          languageRef.current === 'ur'
            ? 'لائیو وائس سروس سے رابطہ نہیں ہو سکا۔ براہِ کرم دوبارہ کوشش کریں۔'
            : 'Unable to connect to live voice session. Please try again.'
        );
        stopConversation();
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone permission is required for voice conversations.';
      setErrorMsg(msg);
      stopConversation();
    }
  };

  const handleSendTextToLive = () => {
    const clean = quickPrompt.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }
    wsRef.current.send(JSON.stringify({ text: clean }));
    appendTranscript('user', clean);
    setQuickPrompt('');
  };

  const examples =
    language === 'ur'
      ? [
          'آج سبزی اور دودھ پر 950 روپے نقد خرچ ہوئے، کھاتے میں لکھ دیں۔',
          'اس مہینے میرا کل کتنا خرچ ہو چکا ہے اور کتنا بجٹ باقی ہے؟',
          'بجلی اور راشن کے خرچ میں بچت کا کوئی آسان مشورہ دیں۔',
        ]
      : [
          'I spent Rs 950 cash on fresh vegetables and milk today, please log it.',
          'How much have I spent this month and how much budget is remaining?',
          'Suggest two practical ways to save on groceries and utilities this month.',
        ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
          {t(language, 'voiceTitle')}
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          {t(language, 'voiceSubtitle')}
        </p>
      </div>

      {/* Main Voice Control Surface */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                status === 'live'
                  ? 'bg-[#6D2849] text-white'
                  : 'bg-[#6D2849]/10 text-[#6D2849]'
              }`}
            >
              {status === 'live' ? (
                <Volume2 className="w-6 h-6" aria-hidden="true" />
              ) : (
                <Mic className="w-6 h-6" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="font-serif text-xl font-semibold text-neutral-900">
                {status === 'live'
                  ? t(language, 'listeningVoice')
                  : status === 'connecting'
                    ? t(language, 'connectingVoice')
                    : t(language, 'brandName')}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {language === 'ur'
                  ? `فعال مہینہ: ${formatMonthLabel(selectedMonth, 'ur')} · باقی بجٹ: ${formatMoney(monthlyBudget - monthExpenses.reduce((s, e) => s + e.amount, 0), currency)}`
                  : `Active month: ${formatMonthLabel(selectedMonth, 'en')} · Remaining: ${formatMoney(monthlyBudget - monthExpenses.reduce((s, e) => s + e.amount, 0), currency)}`}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {status === 'idle' ? (
              <button
                type="button"
                onClick={startConversation}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] focus-visible:ring-offset-2"
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>{t(language, 'startVoice')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopConversation}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <MicOff className="w-4 h-4" aria-hidden="true" />
                <span>{t(language, 'stopVoice')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Audio Input Meter while Live */}
        {status === 'live' && (
          <div className="space-y-2">
            <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#6D2849] transition-all duration-100"
                style={{ width: `${Math.max(4, micLevel)}%` }}
              />
            </div>

            {/* Optional quick text input into active voice session */}
            <div className="flex items-center gap-2 pt-2">
              <input
                type="text"
                value={quickPrompt}
                onChange={(e) => setQuickPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSendTextToLive();
                  }
                }}
                placeholder={
                  language === 'ur'
                    ? 'یا یہاں لکھ کر آواز میں جواب سنیں...'
                    : 'Or type a message to hear a spoken reply...'
                }
                className="flex-1 h-10 px-3.5 text-sm bg-neutral-50 border border-neutral-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
              <button
                type="button"
                onClick={handleSendTextToLive}
                className="h-10 px-4 inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{language === 'ur' ? 'بھیجیں' : 'Send'}</span>
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-[#991B1B]"
          >
            {errorMsg}
          </div>
        )}

        {lastLoggedTitle && (
          <div
            role="status"
            className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center gap-2.5 text-xs font-medium text-[#15803D]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {t(language, 'voiceLoggedBanner')}: {lastLoggedTitle}
            </span>
          </div>
        )}

        {/* Conversation Transcript */}
        <div className="pt-4 border-t border-neutral-200">
          {transcripts.length === 0 ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-neutral-600">
                {t(language, 'voiceExamplesTitle')}
              </p>
              <ul className="space-y-2 text-sm text-neutral-600">
                {examples.map((ex) => (
                  <li
                    key={ex}
                    className="px-4 py-2.5 bg-neutral-50 border border-neutral-200 rounded-lg"
                  >
                    “{ex}”
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {transcripts.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-lg text-sm leading-relaxed ${
                    item.speaker === 'user'
                      ? 'bg-[#F3F5F4] text-neutral-900'
                      : item.speaker === 'system'
                        ? 'bg-emerald-50 border border-emerald-200 text-[#15803D] text-xs font-medium'
                        : 'bg-white border border-neutral-200 text-neutral-900'
                  }`}
                >
                  <p className="text-xs font-semibold text-neutral-500 mb-1">
                    {item.speaker === 'user'
                      ? language === 'ur'
                        ? 'آپ'
                        : 'You'
                      : item.speaker === 'system'
                        ? t(language, 'voiceLoggedBanner')
                        : t(language, 'brandName')}
                  </p>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
