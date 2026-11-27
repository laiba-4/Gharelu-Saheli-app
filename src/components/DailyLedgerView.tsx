import { useState, useMemo, useEffect, FormEvent } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Plus,
} from 'lucide-react';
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
  getCategoryLabel,
  getPaymentMethodLabel,
  getPaymentMethodShort,
} from '../data/categories';
import { t } from '../data/i18n';
import {
  formatDateHeading,
  formatMoney,
  formatMonthLabel,
  getCurrencyMeta,
  getDaysInMonth,
  getDefaultDateForMonth,
} from '../utils/formatters';
import { MonthSwitcher } from './MonthSwitcher';

interface DailyLedgerViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  monthExpenses: Expense[];
  monthlyBudget: number;
  currency: CurrencyCode;
  language: LanguageCode;
  initialCategoryFilter: CategoryId | 'all';
  onClearInitialCategoryFilter: () => void;
  onQuickAdd: (expense: Omit<Expense, 'id' | 'createdAt'>) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  onOpenAddModal: () => void;
  onGoToMonthEnd: () => void;
  onGoToBudgets: () => void;
}

export function DailyLedgerView({
  selectedMonth,
  onChangeMonth,
  monthExpenses,
  monthlyBudget,
  currency,
  language,
  initialCategoryFilter,
  onClearInitialCategoryFilter,
  onQuickAdd,
  onEditExpense,
  onDeleteExpense,
  onOpenAddModal,
  onGoToMonthEnd,
  onGoToBudgets,
}: DailyLedgerViewProps) {
  const [quickDate, setQuickDate] = useState(getDefaultDateForMonth(selectedMonth));
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<CategoryId>('food');
  const [quickPayment, setQuickPayment] = useState<PaymentMethod>('cash');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickError, setQuickError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>(
    initialCategoryFilter
  );
  const [paymentFilter, setPaymentFilter] = useState<PaymentMethod | 'all'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setQuickDate(getDefaultDateForMonth(selectedMonth));
  }, [selectedMonth]);

  useEffect(() => {
    if (initialCategoryFilter !== 'all') {
      setCategoryFilter(initialCategoryFilter);
      onClearInitialCategoryFilter();
    }
  }, [initialCategoryFilter, onClearInitialCategoryFilter]);

  const currencyMeta = getCurrencyMeta(currency);

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const savingsLogged = useMemo(
    () =>
      monthExpenses
        .filter((e) => e.category === 'savings')
        .reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const remainingBalance = monthlyBudget - totalSpent;
  const percentUsed =
    monthlyBudget > 0 ? Math.round((totalSpent / monthlyBudget) * 100) : 0;

  const uniqueDaysWithEntries = useMemo(() => {
    const days = new Set(monthExpenses.map((e) => e.date));
    return days.size;
  }, [monthExpenses]);

  const activeDayDenominator = useMemo(() => {
    const totalDays = getDaysInMonth(selectedMonth);
    const today = new Date();
    const currentKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    if (selectedMonth === currentKey) {
      return Math.max(1, today.getDate());
    }
    return totalDays;
  }, [selectedMonth]);

  const dailyAverage = totalSpent / activeDayDenominator;

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monthExpenses
      .filter((e) => {
        if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
        if (paymentFilter !== 'all' && e.paymentMethod !== paymentFilter) return false;
        if (q) {
          const catUr = getCategoryLabel(e.category, 'ur').toLowerCase();
          const catEn = getCategoryLabel(e.category, 'en').toLowerCase();
          const matchTitle = e.title.toLowerCase().includes(q);
          const matchNote = (e.note ?? '').toLowerCase().includes(q);
          const matchCat = catUr.includes(q) || catEn.includes(q);
          if (!matchTitle && !matchNote && !matchCat) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dateDiff = b.date.localeCompare(a.date);
        if (dateDiff !== 0) return dateDiff;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [monthExpenses, categoryFilter, paymentFilter, searchQuery]);

  const groupedByDate = useMemo(() => {
    const groups: { date: string; subtotal: number; items: Expense[] }[] = [];
    const map = new Map<string, { date: string; subtotal: number; items: Expense[] }>();
    for (const item of filteredExpenses) {
      let group = map.get(item.date);
      if (!group) {
        group = { date: item.date, subtotal: 0, items: [] };
        map.set(item.date, group);
        groups.push(group);
      }
      group.items.push(item);
      group.subtotal += item.amount;
    }
    return groups;
  }, [filteredExpenses]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  const handleQuickSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(quickAmount);
    if (!quickTitle.trim()) {
      setQuickError(
        language === 'ur'
          ? 'خرچ کی تفصیل درج کریں۔'
          : 'Enter what you spent on.'
      );
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setQuickError(
        language === 'ur' ? 'درست رقم درج کریں۔' : 'Enter a valid amount.'
      );
      return;
    }

    onQuickAdd({
      date: quickDate,
      title: quickTitle.trim(),
      category: quickCategory,
      paymentMethod: quickPayment,
      amount: Math.round(numericAmount),
    });

    setQuickTitle('');
    setQuickAmount('');
    setQuickError('');
  };

  const isFiltered =
    searchQuery.trim() !== '' || categoryFilter !== 'all' || paymentFilter !== 'all';

  return (
    <div className="space-y-8">
      {/* Header & Month Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
            {t(language, 'ledgerTitle')}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {t(language, 'ledgerSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <MonthSwitcher
            selectedMonth={selectedMonth}
            language={language}
            onChangeMonth={onChangeMonth}
          />
          <button
            type="button"
            onClick={onGoToMonthEnd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#6D2849] bg-white border border-neutral-200 hover:border-[#6D2849]/40 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t(language, 'viewMonthEnd')}</span>
            {language === 'ur' ? (
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* 4-Column Single-Elevation KPI Band */}
      <section
        aria-label="Monthly overview"
        className="bg-white border border-neutral-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200"
      >
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500">
              {t(language, 'monthlyBudget')}
            </span>
            <button
              type="button"
              onClick={onGoToBudgets}
              className="text-xs font-medium text-[#6D2849] hover:underline whitespace-nowrap shrink-0"
            >
              {t(language, 'adjust')}
            </button>
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-neutral-900">
            {formatMoney(monthlyBudget, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {formatMonthLabel(selectedMonth, language)} · {t(language, 'allowanceLabel')}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'totalSpent')}
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-neutral-900">
            {formatMoney(totalSpent, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {monthExpenses.length} {t(language, 'entriesWord')} · {uniqueDaysWithEntries}{' '}
            {t(language, 'daysWord')} · {percentUsed}% {t(language, 'usedLabel')}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'remainingBalance')}
          </span>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num ${
              remainingBalance < 0
                ? 'text-[#B91C1C]'
                : percentUsed >= 85
                  ? 'text-[#B45309]'
                  : 'text-[#15803D]'
            }`}
          >
            {formatMoney(remainingBalance, currency)}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              remainingBalance < 0
                ? 'text-[#B91C1C]'
                : percentUsed >= 85
                  ? 'text-[#B45309]'
                  : 'text-[#15803D]'
            }`}
          >
            {remainingBalance < 0
              ? `${t(language, 'overBudgetBy')} ${formatMoney(Math.abs(remainingBalance), currency)}`
              : percentUsed >= 85
                ? t(language, 'approachingLimit')
                : t(language, 'onTrack')}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'dailyAverage')}
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-neutral-900">
            {formatMoney(dailyAverage, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {t(language, 'savingsLogged')}:{' '}
            <span className="ltr-num font-mono">{formatMoney(savingsLogged, currency)}</span>
          </p>
        </div>
      </section>

      {/* Inline Quick Daily Entry Strip */}
      <section
        aria-label="Quick add daily expense"
        className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-neutral-900">
            {t(language, 'quickDailyEntry')}
          </h2>
          <span className="text-xs text-neutral-500">
            {t(language, 'quickEntryHint')}
          </span>
        </div>

        <form
          onSubmit={handleQuickSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label
              htmlFor="quick-date"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t(language, 'dateLabel')}
            </label>
            <input
              id="quick-date"
              type="date"
              value={quickDate}
              onChange={(e) => setQuickDate(e.target.value)}
              className="w-full h-10 px-3 text-xs font-mono tabular-nums ltr-num text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="quick-title"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t(language, 'expenseItem')}
            </label>
            <input
              id="quick-title"
              type="text"
              placeholder={t(language, 'expensePlaceholder')}
              value={quickTitle}
              onChange={(e) => {
                setQuickTitle(e.target.value);
                setQuickError('');
              }}
              className="w-full h-10 px-3 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            />
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="quick-category"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t(language, 'categoryLabel')}
            </label>
            <select
              id="quick-category"
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value as CategoryId)}
              className="w-full h-10 px-3 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryLabel(cat.id, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="quick-payment"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t(language, 'modeLabel')}
            </label>
            <select
              id="quick-payment"
              value={quickPayment}
              onChange={(e) => setQuickPayment(e.target.value as PaymentMethod)}
              className="w-full h-10 px-3 text-sm text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {getPaymentMethodLabel(pm.id, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label
              htmlFor="quick-amount"
              className="block text-xs font-medium text-neutral-600 mb-1"
            >
              {t(language, 'amountLabel')} ({currencyMeta.symbol.trim()})
            </label>
            <input
              id="quick-amount"
              type="number"
              inputMode="numeric"
              min="1"
              step="1"
              placeholder="0"
              value={quickAmount}
              onChange={(e) => {
                setQuickAmount(e.target.value);
                setQuickError('');
              }}
              className="w-full h-10 px-3 text-sm font-mono font-semibold tabular-nums ltr-num text-neutral-900 bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            />
          </div>

          <div className="lg:col-span-1">
            <button
              type="submit"
              className="w-full h-10 px-3 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
            >
              {t(language, 'saveBtn')}
            </button>
          </div>
        </form>

        {quickError && (
          <p className="text-xs font-medium text-[#B91C1C]" role="alert">
            {quickError}
          </p>
        )}

        {/* Quick Presets Row */}
        <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center gap-2">
          <span className="text-xs text-neutral-500">
            {t(language, 'frequentLabel')}
          </span>
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setQuickTitle(language === 'ur' ? preset.titleUr : preset.title);
                setQuickCategory(preset.category);
                setQuickPayment(preset.paymentMethod);
                setQuickAmount(String(preset.amount));
                setQuickError('');
              }}
              className="px-2.5 py-1 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {language === 'ur' ? preset.labelUr : preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* Filter Bar + Day-by-Day Ledger */}
      <section
        aria-label="Expense entries"
        className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
      >
        <div className="p-4 sm:px-5 border-b border-neutral-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-neutral-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search expenses"
                placeholder={t(language, 'searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 ps-9 pe-3 text-sm text-neutral-900 bg-neutral-50 border border-neutral-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as CategoryId | 'all')
              }
              className="h-9 px-3 text-sm text-neutral-800 bg-neutral-50 border border-neutral-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
            >
              <option value="all">{t(language, 'allCategories')}</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {getCategoryLabel(cat.id, language)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3">
            <div
              role="group"
              aria-label="Filter by payment method"
              className="inline-flex items-center p-0.5 bg-neutral-100 rounded-lg"
            >
              <button
                type="button"
                onClick={() => setPaymentFilter('all')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  paymentFilter === 'all'
                    ? 'bg-white text-neutral-900 shadow-sm'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {t(language, 'allLabel')}
              </button>
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentFilter(pm.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    paymentFilter === pm.id
                      ? 'bg-white text-neutral-900 shadow-sm'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {getPaymentMethodShort(pm.id, language)}
                </button>
              ))}
            </div>

            {isFiltered && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                  setPaymentFilter('all');
                }}
                className="text-xs font-medium text-[#6D2849] hover:underline whitespace-nowrap shrink-0"
              >
                {t(language, 'resetBtn')}
              </button>
            )}
          </div>
        </div>

        {isFiltered && filteredExpenses.length > 0 && (
          <div className="px-5 py-2.5 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between text-xs text-neutral-600">
            <span>
              {filteredExpenses.length} {t(language, 'entriesWord')}
              {categoryFilter !== 'all'
                ? ` · ${getCategoryLabel(categoryFilter, language)}`
                : ''}
            </span>
            <span className="font-mono font-semibold tabular-nums ltr-num text-neutral-900">
              {t(language, 'subtotalLabel')}: {formatMoney(filteredTotal, currency)}
            </span>
          </div>
        )}

        {groupedByDate.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h3 className="font-serif text-lg font-semibold text-neutral-900">
              {isFiltered
                ? t(language, 'noMatchingTitle')
                : t(language, 'noEntriesForMonth')}
            </h3>
            <p className="mt-1.5 text-sm text-neutral-500 max-w-md mx-auto">
              {isFiltered
                ? t(language, 'noMatchingHint')
                : t(language, 'noEntriesHint')}
            </p>
            <div className="mt-5">
              {isFiltered ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('all');
                    setPaymentFilter('all');
                  }}
                  className="px-4 py-2 text-sm font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                >
                  {t(language, 'clearFilters')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>{t(language, 'logFirstExpense')}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-neutral-200">
            {groupedByDate.map((group) => (
              <div key={group.date}>
                <div className="px-5 py-2.5 bg-[#F3F5F4] flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-neutral-700">
                    {formatDateHeading(group.date, language)}
                  </span>
                  <span className="text-xs font-mono font-semibold tabular-nums ltr-num text-neutral-700">
                    {formatMoney(group.subtotal, currency)}
                  </span>
                </div>

                <ul className="divide-y divide-neutral-100">
                  {group.items.map((entry) => {
                    const isConfirming = confirmDeleteId === entry.id;
                    return (
                      <li
                        key={entry.id}
                        className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-neutral-50/80 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-neutral-900 truncate">
                            {entry.title}
                          </p>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-neutral-500">
                            <span className="font-medium text-neutral-700">
                              {getCategoryLabel(entry.category, language)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {getPaymentMethodLabel(entry.paymentMethod, language)}
                            </span>
                            {entry.note && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate max-w-md">
                                  {entry.note}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="font-mono text-sm font-semibold tabular-nums ltr-num text-neutral-900">
                            {formatMoney(entry.amount, currency)}
                          </span>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-xs font-medium text-neutral-600 hover:text-neutral-900 bg-neutral-100 rounded"
                              >
                                {t(language, 'keepBtn')}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteExpense(entry.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-xs font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded"
                              >
                                {t(language, 'deleteBtn')}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditExpense(entry)}
                                aria-label={`Edit ${entry.title}`}
                                className="p-2 text-neutral-400 hover:text-neutral-800 hover:bg-neutral-100 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(entry.id)}
                                aria-label={`Delete ${entry.title}`}
                                className="p-2 text-neutral-400 hover:text-[#B91C1C] hover:bg-red-50 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
