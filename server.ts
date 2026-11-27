import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  FunctionDeclaration,
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const recordExpenseTool: FunctionDeclaration = {
  name: 'record_household_expense',
  description:
    'Record a new daily household expense in PKR into the user ledger whenever the user mentions spending money or asks to add an expense.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      title: {
        type: Type.STRING,
        description:
          'Short clear description of what was bought or paid (e.g., Fresh sabzi and milk, WAPDA electricity bill).',
      },
      amount: {
        type: Type.NUMBER,
        description: 'Positive numeric amount spent in PKR.',
      },
      category: {
        type: Type.STRING,
        enum: [
          'food',
          'rent',
          'utilities',
          'shopping',
          'savings',
          'domestic_help',
          'health',
          'education',
          'family_misc',
        ],
        description: 'Predefined budget category.',
      },
      paymentMethod: {
        type: Type.STRING,
        enum: ['cash', 'upi', 'card'],
        description:
          'Payment method: cash (purse), upi (Easypaisa/JazzCash), or card (Bank/Card). Defaults to cash.',
      },
      date: {
        type: Type.STRING,
        description: 'Optional YYYY-MM-DD date. Omit to use today.',
      },
      note: {
        type: Type.STRING,
        description: 'Optional short note.',
      },
    },
    required: ['title', 'amount', 'category'],
  },
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Google Search Grounding Endpoint (gemini-4-hydrogen + googleSearch)
  app.post('/api/market-search', async (req, res) => {
    try {
      const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
      const language = req.body?.language === 'en' ? 'en' : 'ur';
      const city =
        typeof req.body?.city === 'string' && req.body.city.trim().length > 0
          ? req.body.city.trim().slice(0, 60)
          : 'Pakistan';

      if (!rawQuery || rawQuery.length > 400) {
        return res.status(400).json({
          error:
            language === 'ur'
              ? 'براہِ کرم 400 حروف سے کم کا واضح سوال درج کریں۔'
              : 'Please provide a clear search question under 400 characters.',
        });
      }

      const ai = getGenAIClient();
      const systemInstruction =
        language === 'ur'
          ? `آپ "گھریلو سہیلی" (Gharelu Saheli) ہیں — پاکستانی خواتین کے لیے ایک بااعتماد گھریلو بجٹ اور بازار ریٹ معاون۔
ہمیشہ تازہ ترین گوگل سرچ معلومات کی بنیاد پر درست، مختصر اور واضح جواب آسان اردو میں دیں۔
قیمتیں پاکستانی روپے (PKR / Rs) میں واضح طور پر بیان کریں۔
آج کے بازار ریٹ، راشن، سبزی، سونا، بجلی یا گیس ٹیرف اور گھریلو بچت کے عملی نکات بلٹ پوائنٹس میں لکھیں۔`
          : `You are "Gharelu Saheli", a trusted Pakistani household budget and market-rate assistant for women.
Use Google Search grounding to provide accurate, up-to-date, practical answers in clear English with prices in Pakistani Rupees (PKR / Rs).
Keep answers concise, structured, and helpful for household monthly budgeting in Pakistan.`;

      const enrichedPrompt = `Location context: ${city}, Pakistan. User question: ${rawQuery}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: enrichedPrompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
        },
      });

      const answer = response.text ?? '';
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

      const seenUrls = new Set<string>();
      const sources: { title: string; uri: string }[] = [];

      for (const chunk of rawChunks) {
        const web = chunk.web;
        if (web?.uri && !seenUrls.has(web.uri)) {
          seenUrls.add(web.uri);
          sources.push({
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }

      return res.json({ answer, sources });
    } catch (error: unknown) {
      const msg =
        error instanceof Error ? error.message : 'Market search request failed.';
      console.error('Market search error:', error);
      return res.status(500).json({ error: msg });
    }
  });

  // Month-End Urdu Analysis & Saving Tips Endpoint (gemini-4-hydrogen)
  app.post('/api/analyze-month', async (req, res) => {
    try {
      const monthLabel =
        typeof req.body?.monthLabel === 'string'
          ? req.body.monthLabel.slice(0, 60)
          : '';
      const currency =
        typeof req.body?.currency === 'string'
          ? req.body.currency.slice(0, 10)
          : 'PKR';
      const monthlyBudget = Number(req.body?.monthlyBudget) || 0;
      const totalSpent = Number(req.body?.totalSpent) || 0;
      const prevMonthSpent = Number(req.body?.prevMonthSpent) || 0;
      const categories = Array.isArray(req.body?.categories)
        ? req.body.categories.slice(0, 12)
        : [];

      const ai = getGenAIClient();

      const categoryLines = categories
        .map(
          (c: {
            label?: string;
            spent?: number;
            budget?: number;
            count?: number;
          }) =>
            `- ${String(c.label ?? '')}: Spent ${currency} ${Number(c.spent ?? 0)}, Budget ${currency} ${Number(c.budget ?? 0)} (${Number(c.count ?? 0)} entries)`
        )
        .join('\n');

      const prompt = `Analyze this Pakistani household's monthly expense summary and respond strictly in warm, encouraging, natural Pakistani Urdu.

Month: ${monthLabel}
Currency: ${currency}
Monthly Household Budget: ${currency} ${monthlyBudget}
Total Spent: ${currency} ${totalSpent}
Remaining Balance: ${currency} ${monthlyBudget - totalSpent}
Previous Month Total Spent: ${currency} ${prevMonthSpent}

Category Breakdown:
${categoryLines || 'No category entries yet.'}

Instructions:
1. Write a short, encouraging 2-3 sentence summary in natural Urdu appreciating the user's effort and highlighting their biggest category or positive progress.
2. Provide exactly 3 practical, household-friendly saving tips tailored to Pakistani women (mentioning realistic PKR figures based on their actual categories above).
3. Keep the tone respectful, motivating, and easy to read.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'آپ "گھریلو سہیلی" ہیں — پاکستانی خواتین کے لیے ایک حوصلہ افزا، باوقار اور عملی گھریلو بجٹ مشیر۔ ہمیشہ صاف، آسان اور شائستہ اردو میں مختصر خلاصہ اور 3 عملی بچت کے مشورے دیں۔',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              encouragingSummary: {
                type: Type.STRING,
                description:
                  'A short, warm, encouraging 2-3 sentence monthly summary in natural Urdu.',
              },
              savingTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Three concise, practical household saving tips in Urdu tailored to the monthly data.',
              },
            },
            required: ['encouragingSummary', 'savingTips'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        encouragingSummary?: string;
        savingTips?: string[];
      };

      return res.json({
        encouragingSummary: parsed.encouragingSummary ?? '',
        savingTips: Array.isArray(parsed.savingTips)
          ? parsed.savingTips.slice(0, 4)
          : [],
      });
    } catch (error: unknown) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Unable to analyze monthly expenses right now.';
      console.error('Monthly analysis error:', error);
      return res.status(500).json({ error: msg });
    }
  });

  const server = http.createServer(app);

  // WebSocket Server for Gemini Live API (gemini-3.8-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '';
    if (reqUrl.startsWith('/api/live')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } else if (isProduction) {
      socket.destroy();
    }
  });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null =
      null;
    let isClosing = false;

    const sendToClient = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const initLiveSession = async (
      language: 'ur' | 'en',
      budgetContext: string
    ) => {
      try {
        const ai = getGenAIClient();
        const systemInstruction =
          language === 'ur'
            ? `آپ "گھریلو سہیلی" ہیں — پاکستانی خواتین کی دوستانہ، باوقار اور مددگار گھریلو بجٹ سہیلی۔
آپ قدرتی، شائستہ پاکستانی اردو میں بات کریں (اور اگر صارف انگریزی میں بولے تو انگریزی میں جواب دیں)۔
تمام رقوم پاکستانی روپے (PKR) میں بیان کریں۔ جواب مختصر، واضح اور گھریلو انداز میں دیں۔
اگر صارف کوئی نیا خرچ بتائے (مثلاً "آج سبزی اور دودھ 850 روپے کا لیا") تو فوراً record_household_expense ٹول استعمال کر کے خرچ درج کریں اور پھر آواز میں تصدیق کریں۔
صارف کے موجودہ مہینے کے بجٹ کا خلاصہ:
${budgetContext}`
            : `You are "Gharelu Saheli", a warm, respectful household budget companion for Pakistani women.
Speak naturally in clear English (or Urdu if the user speaks Urdu). Always refer to currency in Pakistani Rupees (PKR / Rs). Keep responses concise and practical.
Whenever the user mentions a daily expense they want logged, call the record_household_expense tool right away and confirm aloud.
Current monthly household budget context:
${budgetContext}`;

        const session = await ai.live.connect({
          model: 'gemini-3.8-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            tools: [{ functionDeclarations: [recordExpenseTool] }],
            systemInstruction,
          },
          callbacks: {
            onopen: () => {
              sendToClient({ type: 'ready' });
            },
            onmessage: (message: LiveServerMessage) => {
              const content = message.serverContent;

              if (content?.inputTranscription?.text) {
                sendToClient({
                  type: 'inputTranscript',
                  text: content.inputTranscription.text,
                });
              }

              if (content?.outputTranscription?.text) {
                sendToClient({
                  type: 'outputTranscript',
                  text: content.outputTranscription.text,
                });
              }

              for (const part of content?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  sendToClient({
                    type: 'audio',
                    data: part.inlineData.data,
                  });
                }
              }

              if (content?.interrupted) {
                sendToClient({ type: 'interrupted' });
              }

              if (content?.turnComplete) {
                sendToClient({ type: 'turnComplete' });
              }

              // Handle function calls (e.g. voice expense logging)
              const calls = message.toolCall?.functionCalls ?? [];
              if (calls.length > 0 && liveSession) {
                for (const call of calls) {
                  if (call.name === 'record_household_expense') {
                    const args = (call.args ?? {}) as Record<string, unknown>;
                    const title =
                      typeof args.title === 'string' && args.title.trim()
                        ? args.title.trim().slice(0, 140)
                        : 'Household Expense';
                    const amount = Math.round(Number(args.amount) || 0);
                    const category =
                      typeof args.category === 'string' ? args.category : 'food';
                    const paymentMethod =
                      args.paymentMethod === 'upi' || args.paymentMethod === 'card'
                        ? args.paymentMethod
                        : 'cash';
                    const date =
                      typeof args.date === 'string' &&
                      /^\d{4}-\d{2}-\d{2}$/.test(args.date)
                        ? args.date
                        : undefined;
                    const note =
                      typeof args.note === 'string'
                        ? args.note.trim().slice(0, 240)
                        : undefined;

                    if (amount > 0) {
                      sendToClient({
                        type: 'tool_expense',
                        expense: {
                          title,
                          amount,
                          category,
                          paymentMethod,
                          date,
                          note,
                        },
                      });
                      liveSession.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              status: 'recorded',
                              title,
                              amountPKR: amount,
                              category,
                            },
                          },
                        ],
                      });
                    } else {
                      liveSession.sendToolResponse({
                        functionResponses: [
                          {
                            id: call.id,
                            name: call.name,
                            response: {
                              status: 'error',
                              message: 'Amount must be greater than zero.',
                            },
                          },
                        ],
                      });
                    }
                  }
                }
              }
            },
            onerror: (err: unknown) => {
              const message =
                err instanceof Error ? err.message : 'Live session error.';
              console.error('Gemini Live session error:', err);
              sendToClient({ type: 'error', message });
            },
            onclose: () => {
              if (!isClosing) {
                sendToClient({ type: 'closed' });
              }
            },
          },
        });

        if (isClosing) {
          session.close();
          return;
        }
        liveSession = session;
      } catch (err: unknown) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to start Gemini Live voice session.';
        console.error('Failed to connect Gemini Live:', err);
        sendToClient({ type: 'error', message });
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          language?: 'ur' | 'en';
          context?: string;
        };

        if (msg.type === 'init') {
          if (!liveSession) {
            await initLiveSession(
              msg.language === 'en' ? 'en' : 'ur',
              typeof msg.context === 'string' ? msg.context.slice(0, 2500) : ''
            );
          }
          return;
        }

        if (msg.audio && liveSession) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
          return;
        }

        if (msg.text && liveSession) {
          liveSession.sendRealtimeInput({
            text: msg.text.slice(0, 500),
          });
        }
      } catch (err) {
        console.error('Live WS message handling error:', err);
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      if (liveSession) {
        try {
          liveSession.close();
        } catch {
          // ignore close errors
        }
        liveSession = null;
      }
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Gharelu Saheli server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
