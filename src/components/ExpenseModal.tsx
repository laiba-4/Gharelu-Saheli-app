import { useState, useEffect, FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  CategoryId,
  CurrencyCode,
  Expense,
  LanguageCode,
  PaymentMethod,
} from '../types/budget';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  QUICK_PRESETS,
  getCategoryDesc,
  getCategoryLabel,
  getPaymentMethodLabel,
} from '../data/categories';
import { t } from '../data/i18n';
import { getCurrencyMeta, getDefaultDateForMonth } from '../utils/formatters';

interface ExpenseModalProps {
  open: boolean;
  editingExpense: Expense | null;
  selectedMonth: string;
  currency: CurrencyCode;
  language: LanguageCode;
  onClose: () => void;
  onSave: (
    data: Omit<Expense, 'id' | 'createdAt'>,
    editingId?: string
  ) => void;
}

export function ExpenseModal({
  open,
  editingExpense,
  selectedMonth,
  currency,
  language,
  onClose,
  onSave,
}: ExpenseModalProps) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [date, setDate] = useState(getDefaultDateForMonth(selectedMonth));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const currencyMeta = getCurrencyMeta(currency);

  useEffect(() => {
    if (!open) return;
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmount(String(editingExpense.amount));
      setCategory(editingExpense.category);
      setPaymentMethod(editingExpense.paymentMethod);
      setDate(editingExpense.date);
      setNote(editingExpense.note ?? '');
      setError('');
    } else {
      setTitle('');
      setAmount('');
      setCategory('food');
      setPaymentMethod('cash');
      setDate(getDefaultDateForMonth(selectedMonth));
      setNote('');
      setError('');
    }
  }, [open, editingExpense, selectedMonth]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim()) {
      setError(
        language === 'ur'
          ? 'براہِ کرم خرچ کی تفصیل درج کریں۔'
          : 'Please enter an expense description.'
      );
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError(
        language === 'ur'
          ? 'براہِ کرم صفر سے بڑی درست رقم درج کریں۔'
          : 'Please enter a valid amount greater than 0.'
      );
      return;
    }
    if (!date) {
      setError(
        language === 'ur' ? 'براہِ کرم تاریخ منتخب کریں۔' : 'Please pick a date.'
      );
      return;
    }

    onSave(
      {
        title: title.trim(),
        amount: Math.round(numericAmount),
        category,
        paymentMethod,
        date,
        note: note.trim() || undefined,
      },
      editingExpense?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/45 backdrop-blur-[1px] no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-neutral-200 shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 shrink-0">
          <h2
            id="expense-modal-title"
            className="font-serif text-xl font-semibold text-neutral-900"
          >
            {editingExpense
              ? t(language, 'editEntryTitle')
              : t(language, 'newEntryTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {!editingExpense && (
            <div>
              <p className="text-xs font-medium text-neutral-500 mb-2">
                {t(language, 'quickFillLabel')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setTitle(language === 'ur' ? preset.titleUr : preset.title);
                      setCategory(preset.category);
                      setAmount(String(preset.amount));
                      setPaymentMethod(preset.paymentMethod);
                      setError('');
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
                  >
                    {language === 'ur' ? preset.labelUr : preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-expense-amount"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                {t(language, 'amountLabel')} ({currencyMeta.symbol.trim()})
              </label>
              <input
                id="modal-expense-amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                required
                placeholder="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError('');
                }}
                className="w-full px-3.5 py-2.5 text-base font-mono font-semibold tabular-nums ltr-num text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849] focus:border-[#6D2849]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-expense-date"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                {t(language, 'dateLabel')}
              </label>
              <input
                id="modal-expense-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums ltr-num text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849] focus:border-[#6D2849]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-expense-title"
              className="block text-xs font-medium text-neutral-700 mb-1.5"
            >
              {t(language, 'whatWasExpense')}
            </label>
            <input
              id="modal-expense-title"
              type="text"
              required
              placeholder={t(language, 'expensePlaceholder')}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              className="w-full px-3.5 py-2.5 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849] focus:border-[#6D2849]"
            />
          </div>

          {/* Predefined Category Selection Grid */}
          <div>
            <span className="block text-xs font-medium text-neutral-700 mb-1.5">
              {t(language, 'categoryLabel')}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    aria-pressed={selected}
                    className={`px-3 py-2 text-xs font-medium rounded-lg border text-start transition-colors duration-150 truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] ${
                      selected
                        ? 'bg-[#6D2849] text-white border-[#6D2849]'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400'
                    }`}
                    title={getCategoryDesc(cat.id, language)}
                  >
                    {getCategoryLabel(cat.id, language)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Method Segmented Selector */}
          <div>
            <span className="block text-xs font-medium text-neutral-700 mb-1.5">
              {t(language, 'modeLabel')}
            </span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-100 rounded-lg">
              {PAYMENT_METHODS.map((pm) => {
                const selected = paymentMethod === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    aria-pressed={selected}
                    className={`px-2 py-2 text-xs font-medium rounded-md transition-colors truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] ${
                      selected
                        ? 'bg-white text-neutral-900 shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {getPaymentMethodLabel(pm.id, language)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-expense-note"
              className="block text-xs font-medium text-neutral-700 mb-1.5"
            >
              {t(language, 'shortNoteOptional')}
            </label>
            <input
              id="modal-expense-note"
              type="text"
              placeholder={t(language, 'notePlaceholder')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849] focus:border-[#6D2849]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[#B91C1C]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-neutral-700 hover:text-neutral-900 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {t(language, 'cancelBtn')}
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] focus-visible:ring-offset-2"
            >
              {editingExpense
                ? t(language, 'saveChanges')
                : t(language, 'saveBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
