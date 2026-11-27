import { useState, useMemo, FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  CategoryId,
  CurrencyCode,
  LanguageCode,
  PaymentMethod,
  RecurringBill,
} from '../types/budget';
import {
  CATEGORIES,
  PAYMENT_METHODS,
  getCategoryLabel,
  getPaymentMethodLabel,
} from '../data/categories';
import { t } from '../data/i18n';
import {
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  getCurrencyMeta,
} from '../utils/formatters';
import { MonthSwitcher } from './MonthSwitcher';

interface FixedBillsViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  bills: RecurringBill[];
  currency: CurrencyCode;
  language: LanguageCode;
  onToggleBillPaid: (
    billId: string,
    monthKey: string,
    alsoLogExpense: boolean
  ) => void;
  onAddBill: (bill: Omit<RecurringBill, 'id' | 'paidMonths'>) => void;
  onDeleteBill: (id: string) => void;
}

export function FixedBillsView({
  selectedMonth,
  onChangeMonth,
  bills,
  currency,
  language,
  onToggleBillPaid,
  onAddBill,
  onDeleteBill,
}: FixedBillsViewProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryId>('utilities');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('5');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [autoLogExpense, setAutoLogExpense] = useState(true);

  const currencyMeta = getCurrencyMeta(currency);

  const sortedBills = useMemo(
    () => bills.slice().sort((a, b) => a.dueDay - b.dueDay),
    [bills]
  );

  const summary = useMemo(() => {
    let paidTotal = 0;
    let pendingTotal = 0;
    let paidCount = 0;
    for (const bill of bills) {
      if (bill.paidMonths[selectedMonth]) {
        paidTotal += bill.amount;
        paidCount += 1;
      } else {
        pendingTotal += bill.amount;
      }
    }
    return {
      paidTotal,
      pendingTotal,
      paidCount,
      total: paidTotal + pendingTotal,
    };
  }, [bills, selectedMonth]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    const numericDay = Math.min(31, Math.max(1, Number(dueDay) || 1));
    if (!name.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0)
      return;

    onAddBill({
      name: name.trim(),
      category,
      amount: Math.round(numericAmount),
      dueDay: Math.round(numericDay),
      paymentMethod,
    });

    setName('');
    setAmount('');
    setDueDay('5');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
            {t(language, 'billsTitle')}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {t(language, 'billsSubtitle')}
          </p>
        </div>
        <MonthSwitcher
          selectedMonth={selectedMonth}
          language={language}
          onChangeMonth={onChangeMonth}
        />
      </div>

      {/* 3-Column Summary Band */}
      <section className="bg-white border border-neutral-200 rounded-xl grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200">
        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'totalFixed')}
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-neutral-900">
            {formatMoney(summary.total, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {bills.length} {t(language, 'recurringItems')}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'paidInMonth')}
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-[#15803D]">
            {formatMoney(summary.paidTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {summary.paidCount} / {bills.length} {t(language, 'settledOf')}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'remainingPending')}
          </span>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num ${
              summary.pendingTotal > 0 ? 'text-[#B45309]' : 'text-[#15803D]'
            }`}
          >
            {formatMoney(summary.pendingTotal, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {summary.pendingTotal === 0
              ? t(language, 'allSettled')
              : `${bills.length - summary.paidCount} ${t(language, 'pendingPayments')}`}
          </p>
        </div>
      </section>

      {/* Checklist Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-semibold text-neutral-900">
            {formatMonthLabel(selectedMonth, language)} —{' '}
            {t(language, 'checklistTitle')}
          </h2>
          <label className="inline-flex items-center gap-2 text-xs text-neutral-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoLogExpense}
              onChange={(e) => setAutoLogExpense(e.target.checked)}
              className="w-4 h-4 rounded accent-[#6D2849]"
            />
            <span>{t(language, 'autoLogCheck')}</span>
          </label>
        </div>

        {sortedBills.length === 0 ? (
          <div className="p-12 text-center text-sm text-neutral-500">
            {t(language, 'noEntriesForMonth')}
          </div>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {sortedBills.map((bill) => {
              const paidRecord = bill.paidMonths[selectedMonth];
              const isPaid = Boolean(paidRecord);
              return (
                <li
                  key={bill.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBillPaid(bill.id, selectedMonth, autoLogExpense)
                      }
                      aria-label={
                        isPaid
                          ? `Mark ${bill.name} unpaid`
                          : `Mark ${bill.name} paid`
                      }
                      className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] ${
                        isPaid
                          ? 'bg-[#15803D] border-[#15803D] text-white'
                          : 'bg-white border-neutral-300 hover:border-[#6D2849]'
                      }`}
                    >
                      {isPaid && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          isPaid
                            ? 'text-neutral-500 line-through'
                            : 'text-neutral-900'
                        }`}
                      >
                        {bill.name}
                      </p>
                      <p className="text-xs text-neutral-500 mt-0.5">
                        {getCategoryLabel(bill.category, language)} ·{' '}
                        {t(language, 'dueDayWord')} {bill.dueDay} ·{' '}
                        {getPaymentMethodLabel(bill.paymentMethod, language)}
                        {paidRecord &&
                          ` · ${t(language, 'paidOnWord')} ${formatShortDate(paidRecord.paidOn, language)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 ps-8 sm:ps-0">
                    <span className="font-mono text-sm font-semibold tabular-nums ltr-num text-neutral-900">
                      {formatMoney(bill.amount, currency)}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        onToggleBillPaid(bill.id, selectedMonth, autoLogExpense)
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isPaid
                          ? 'text-neutral-600 bg-neutral-100 hover:bg-neutral-200'
                          : 'text-white bg-[#6D2849] hover:bg-[#581F3B]'
                      }`}
                    >
                      {isPaid ? t(language, 'markUnpaid') : t(language, 'markPaid')}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteBill(bill.id)}
                      aria-label={`Remove ${bill.name}`}
                      className="p-2 text-neutral-400 hover:text-[#B91C1C] hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Add New Recurring Bill Form */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6">
        <h2 className="font-serif text-lg font-semibold text-neutral-900 mb-4">
          {t(language, 'addBillTitle')}
        </h2>
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
        >
          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-neutral-600 mb-1">
              {t(language, 'billNameLabel')}
            </label>
            <input
              type="text"
              required
              placeholder={t(language, 'billNamePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-neutral-600 mb-1">
              {t(language, 'categoryLabel')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryLabel(cat.id, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-neutral-600 mb-1">
              {t(language, 'amountLabel')} ({currencyMeta.symbol.trim()})
            </label>
            <input
              type="number"
              required
              min="1"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 px-3 text-sm font-mono tabular-nums ltr-num bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            />
          </div>

          <div className="lg:col-span-1">
            <label className="block text-xs font-medium text-neutral-600 mb-1">
              {t(language, 'dueDayWord')}
            </label>
            <input
              type="number"
              min="1"
              max="31"
              value={dueDay}
              onChange={(e) => setDueDay(e.target.value)}
              className="w-full h-10 px-2.5 text-sm font-mono tabular-nums ltr-num bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-neutral-600 mb-1">
              {t(language, 'modeLabel')}
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full h-10 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {getPaymentMethodLabel(pm.id, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1">
            <button
              type="submit"
              className="w-full h-10 inline-flex items-center justify-center gap-1 px-3 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>{t(language, 'addBtn')}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
