import { useState, FormEvent } from 'react';
import { Search, ExternalLink, Loader2 } from 'lucide-react';
import { LanguageCode } from '../types/budget';
import { t } from '../data/i18n';

interface MarketRatesViewProps {
  language: LanguageCode;
}

interface SearchSource {
  title: string;
  uri: string;
}

const PAKISTAN_CITIES = [
  { id: 'Lahore', ur: 'لاہور' },
  { id: 'Karachi', ur: 'کراچی' },
  { id: 'Islamabad', ur: 'اسلام آباد' },
  { id: 'Rawalpindi', ur: 'راولپنڈی' },
  { id: 'Faisalabad', ur: 'فیصل آباد' },
  { id: 'Multan', ur: 'ملتان' },
  { id: 'Peshawar', ur: 'پشاور' },
  { id: 'Quetta', ur: 'کوئٹہ' },
];

export function MarketRatesView({ language }: MarketRatesViewProps) {
  const [city, setCity] = useState('Lahore');
  const [queryText, setQueryText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [answer, setAnswer] = useState('');
  const [sources, setSources] = useState<SearchSource[]>([]);

  const quickQueries =
    language === 'ur'
      ? [
          'آج آٹا، چینی، کوکنگ آئل اور دالوں کے تازہ ریٹ کیا ہیں؟',
          'آج پاکستان میں سونے (24K اور 22K فی تولہ) کا تازہ ریٹ کیا ہے؟',
          'آج سبزی منڈی میں ٹماٹر، پیاز، آلو اور مرغی گوشت کا ریٹ کیا ہے؟',
          'پاکستان میں گھریلو بجلی اور سوئی گیس کے تازہ ٹیرف اور بچت کے طریقے',
        ]
      : [
          'Today flour (atta), sugar, cooking oil, and pulses rates in Pakistan?',
          'Today gold rate per tola (24K and 22K) in Pakistan in PKR?',
          'Today tomato, onion, potato, and chicken meat prices in local bazaar?',
          'Latest domestic electricity and Sui Gas tariff slabs in Pakistan',
        ];

  const runSearch = async (textToSearch: string) => {
    const clean = textToSearch.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg('');

    try {
      const resp = await fetch('/api/market-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: clean,
          language,
          city,
        }),
      });

      const data = (await resp.json()) as {
        answer?: string;
        sources?: SearchSource[];
        error?: string;
      };

      if (!resp.ok) {
        throw new Error(data.error || 'Unable to fetch market rates.');
      }

      setAnswer(data.answer ?? '');
      setSources(Array.isArray(data.sources) ? data.sources : []);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not load live market rates right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runSearch(queryText);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
          {t(language, 'marketTitle')}
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          {t(language, 'marketSubtitle')}
        </p>
      </div>

      {/* Search Card */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-3">
            <label
              htmlFor="market-city"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t(language, 'cityLabel')}
            </label>
            <select
              id="market-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full h-10 px-3 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === 'ur' ? `${c.ur} (${c.id})` : c.id}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-6">
            <label
              htmlFor="market-query"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {language === 'ur' ? 'سوال لکھیں' : 'Ask about today’s rates'}
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="market-query"
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={t(language, 'searchMarketPlaceholder')}
                className="w-full h-10 ps-9 pe-3 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <button
              type="submit"
              disabled={loading || !queryText.trim()}
              className="w-full h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>{language === 'ur' ? 'تلاش جاری...' : 'Searching...'}</span>
                </>
              ) : (
                <span>{t(language, 'searchMarketBtn')}</span>
              )}
            </button>
          </div>
        </form>

        {/* Quick Pakistani Household Market Rate Buttons */}
        <div className="pt-3 border-t border-neutral-100 flex flex-wrap gap-2">
          {quickQueries.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => {
                setQueryText(q);
                void runSearch(q);
              }}
              className="px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 rounded-md transition-colors text-start"
            >
              {q}
            </button>
          ))}
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm font-medium text-[#991B1B]"
        >
          {errorMsg}
        </div>
      )}

      {/* Grounded Result Display */}
      {loading && (
        <div className="bg-white border border-neutral-200 rounded-xl p-8 flex items-center gap-3 text-sm text-neutral-600">
          <Loader2 className="w-5 h-5 animate-spin text-[#6D2849]" aria-hidden="true" />
          <span>{t(language, 'searchingMarket')}</span>
        </div>
      )}

      {!loading && answer && (
        <section className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
          <div className="whitespace-pre-wrap text-sm sm:text-base leading-relaxed text-neutral-800">
            {answer}
          </div>

          {sources.length > 0 && (
            <div className="pt-4 border-t border-neutral-200 space-y-2">
              <h2 className="text-xs font-semibold text-neutral-500">
                {t(language, 'sourcesTitle')}
              </h2>
              <ul className="space-y-1.5">
                {sources.map((src) => (
                  <li key={src.uri}>
                    <a
                      href={src.uri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D2849] hover:underline break-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{src.title}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
