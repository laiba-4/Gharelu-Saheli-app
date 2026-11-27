import { useState, useEffect, useRef, FormEvent, ChangeEvent } from 'react';
import { X, Download, Upload, RotateCcw, Trash2 } from 'lucide-react';
import {
  BudgetState,
  CurrencyCode,
  LanguageCode,
  UserPreferences,
} from '../types/budget';
import { CURRENCIES } from '../data/categories';
import { t } from '../data/i18n';

interface SettingsModalProps {
  open: boolean;
  state: BudgetState;
  onClose: () => void;
  onSavePreferences: (updates: Partial<UserPreferences>) => void;
  onClearExpenses: () => void;
  onRestoreSample: () => void;
  onImportBackup: (jsonText: string) => boolean;
}

export function SettingsModal({
  open,
  state,
  onClose,
  onSavePreferences,
  onClearExpenses,
  onRestoreSample,
  onImportBackup,
}: SettingsModalProps) {
  const lang = state.preferences.language;
  const [ownerName, setOwnerName] = useState(state.preferences.ownerName);
  const [householdName, setHouseholdName] = useState(
    state.preferences.householdName
  );
  const [currency, setCurrency] = useState<CurrencyCode>(
    state.preferences.currency
  );
  const [language, setLanguage] = useState<LanguageCode>(
    state.preferences.language
  );
  const [monthlyBudget, setMonthlyBudget] = useState(
    String(state.preferences.monthlyBudget)
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setOwnerName(state.preferences.ownerName);
    setHouseholdName(state.preferences.householdName);
    setCurrency(state.preferences.currency);
    setLanguage(state.preferences.language);
    setMonthlyBudget(String(state.preferences.monthlyBudget));
    setConfirmClear(false);
    setStatusMessage('');
  }, [open, state.preferences]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const numericBudget = Math.max(0, Number(monthlyBudget) || 0);
    onSavePreferences({
      ownerName: ownerName.trim() || 'آمنہ طارق',
      householdName: householdName.trim() || 'طارق ہوم کھاتہ',
      currency,
      language,
      monthlyBudget: Math.round(numericBudget),
    });
    onClose();
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `gharelu-saheli-backup-${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage(
      lang === 'ur'
        ? 'بیک اپ فائل آپ کے ڈیوائس پر ڈاؤن لوڈ ہو گئی ہے۔'
        : 'Backup file downloaded to your device.'
    );
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result ?? ''));
      setStatusMessage(
        ok
          ? lang === 'ur'
            ? 'بیک اپ کامیابی سے بحال ہو گیا۔'
            : 'Backup restored successfully.'
          : lang === 'ur'
            ? 'بیک اپ فائل درست نہیں ہے۔ براہِ کرم صحیح JSON فائل منتخب کریں۔'
            : 'Could not read backup file. Please choose a valid JSON export.'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/45 backdrop-blur-[1px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-neutral-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 shrink-0">
          <h2
            id="settings-modal-title"
            className="font-serif text-xl font-semibold text-neutral-900"
          >
            {t(lang, 'settingsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pref-owner"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  {t(lang, 'yourNameLabel')}
                </label>
                <input
                  id="pref-owner"
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                />
              </div>
              <div>
                <label
                  htmlFor="pref-household"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  {t(lang, 'ledgerNameLabel')}
                </label>
                <input
                  id="pref-household"
                  type="text"
                  value={householdName}
                  onChange={(e) => setHouseholdName(e.target.value)}
                  className="w-full px-3 py-2 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="pref-language"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  {t(lang, 'languageLabel')}
                </label>
                <select
                  id="pref-language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                  className="w-full px-3 py-2 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                >
                  <option value="ur">اردو (Urdu)</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-currency"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  {t(lang, 'currencyLabel')}
                </label>
                <select
                  id="pref-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="pref-budget"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  {t(lang, 'monthlyBudget')}
                </label>
                <input
                  id="pref-budget"
                  type="number"
                  min="0"
                  step="500"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums ltr-num text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {t(lang, 'savePreferences')}
              </button>
            </div>
          </form>

          <div className="pt-5 border-t border-neutral-200 space-y-3">
            <h3 className="text-sm font-semibold text-neutral-900">
              {t(lang, 'backupTitle')}
            </h3>
            <p className="text-xs text-neutral-600 leading-relaxed">
              {t(lang, 'backupDesc')}
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t(lang, 'exportJson')}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t(lang, 'importJson')}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => {
                  onRestoreSample();
                  setStatusMessage(
                    lang === 'ur'
                      ? 'نمونہ گھریلو ڈیٹا لوڈ ہو گیا۔'
                      : 'Sample household entries restored.'
                  );
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t(lang, 'loadSample')}</span>
              </button>
            </div>

            <div className="pt-2">
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#B91C1C] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t(lang, 'startFresh')}</span>
                </button>
              ) : (
                <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <span className="text-xs text-[#991B1B] font-medium flex-1">
                    {t(lang, 'confirmClearText')}
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 rounded-md"
                  >
                    {t(lang, 'cancelBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearExpenses();
                      setConfirmClear(false);
                      setStatusMessage(
                        lang === 'ur'
                          ? 'تمام اخراجات صاف کر دیے گئے ہیں۔'
                          : 'All expense entries cleared.'
                      );
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-md"
                  >
                    {t(lang, 'clearAllBtn')}
                  </button>
                </div>
              )}
            </div>

            {statusMessage && (
              <p className="text-xs font-medium text-[#15803D]" role="status">
                {statusMessage}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
