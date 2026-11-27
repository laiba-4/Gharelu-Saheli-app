import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  Download,
  Printer,
  ArrowUpRight,
  Loader2,
  BookOpenCheck,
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
  getCategoryLabel,
  getPaymentMethodLabel,
} from '../data/categories';
import { t } from '../data/i18n';
import {
  exportMonthlyReportToCsv,
  formatMoney,
  formatMonthLabel,
  formatShortDate,
  formatShortMonthLabel,
  getDaysInMonth,
  getMonthKey,
  shiftMonth,
} from '../utils/formatters';
import { MonthSwitcher } from './MonthSwitcher';

interface MonthEndReviewViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  allExpenses: Expense[];
  monthExpenses: Expense[];
  monthlyBudget: number;
  categoryBudgets: Record<CategoryId, number>;
  currency: CurrencyCode;
  language: LanguageCode;
  householdName: string;
  reflection: string;
  onUpdateReflection: (monthKey: string, text: string) => void;
  onInspectCategory: (category: CategoryId) => void;
}

interface UrduAnalysisResult {
  monthKey: string;
  encouragingSummary: string;
  savingTips: string[];
}

export function MonthEndReviewView({
  selectedMonth,
  onChangeMonth,
  allExpenses,
  monthExpenses,
  monthlyBudget,
  categoryBudgets,
  currency,
  language,
  householdName,
  reflection,
  onUpdateReflection,
  onInspectCategory,
}: MonthEndReviewViewProps) {
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<UrduAnalysisResult | null>(
    null
  );
  const [csvNotice, setCsvNotice] = useState('');

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const prevMonthKey = useMemo(
    () => shiftMonth(selectedMonth, -1),
    [selectedMonth]
  );

  const prevMonthSpent = useMemo(
    () =>
      allExpenses
        .filter((e) => getMonthKey(e.date) === prevMonthKey)
        .reduce((sum, e) => sum + e.amount, 0),
    [allExpenses, prevMonthKey]
  );

  const monthDelta = totalSpent - prevMonthSpent;
  const remaining = monthlyBudget - totalSpent;
  const savingsCategoryTotal = useMemo(
    () =>
      monthExpenses
        .filter((e) => e.category === 'savings')
        .reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  // Category-by-category closing summary
  const categorySummary = useMemo(() => {
    const spentMap: Record<CategoryId, number> = {} as Record<CategoryId, number>;
    const countMap: Record<CategoryId, number> = {} as Record<CategoryId, number>;

    for (const cat of CATEGORIES) {
      spentMap[cat.id] = 0;
      countMap[cat.id] = 0;
    }

    for (const exp of monthExpenses) {
      spentMap[exp.category] = (spentMap[exp.category] ?? 0) + exp.amount;
      countMap[exp.category] = (countMap[exp.category] ?? 0) + 1;
    }

    return CATEGORIES.map((cat) => {
      const spent = spentMap[cat.id] ?? 0;
      const budget = categoryBudgets[cat.id] ?? 0;
      const variance = budget - spent;
      const sharePct = totalSpent > 0 ? (spent / totalSpent) * 100 : 0;
      const utilizationPct =
        budget > 0 ? Math.round((spent / budget) * 100) : spent > 0 ? 100 : 0;
      return {
        ...cat,
        displayLabel: getCategoryLabel(cat.id, language),
        spent,
        budget,
        variance,
        sharePct,
        utilizationPct,
        count: countMap[cat.id] ?? 0,
      };
    }).sort((a, b) => b.spent - a.spent);
  }, [monthExpenses, categoryBudgets, totalSpent, language]);

  const topCategory = categorySummary[0];

  const dailyChartData = useMemo(() => {
    const daysCount = getDaysInMonth(selectedMonth);
    const byDay = new Map<number, number>();
    for (const exp of monthExpenses) {
      const dayNum = Number(exp.date.slice(8, 10));
      byDay.set(dayNum, (byDay.get(dayNum) ?? 0) + exp.amount);
    }
    return Array.from({ length: daysCount }, (_, idx) => {
      const day = idx + 1;
      return {
        day: String(day),
        amount: byDay.get(day) ?? 0,
      };
    });
  }, [selectedMonth, monthExpenses]);

  const highestSpendDay = useMemo(() => {
    let best = { date: '', amount: 0 };
    const byDate = new Map<string, number>();
    for (const exp of monthExpenses) {
      const next = (byDate.get(exp.date) ?? 0) + exp.amount;
      byDate.set(exp.date, next);
      if (next > best.amount) {
        best = { date: exp.date, amount: next };
      }
    }
    return best;
  }, [monthExpenses]);

  const paymentBreakdown = useMemo(() => {
    const totals: Record<PaymentMethod, { amount: number; count: number }> = {
      cash: { amount: 0, count: 0 },
      upi: { amount: 0, count: 0 },
      card: { amount: 0, count: 0 },
    };
    for (const exp of monthExpenses) {
      totals[exp.paymentMethod].amount += exp.amount;
      totals[exp.paymentMethod].count += 1;
    }
    return (['cash', 'upi', 'card'] as PaymentMethod[]).map((method) => ({
      method,
      label: getPaymentMethodLabel(method, language),
      amount: totals[method].amount,
      count: totals[method].count,
      sharePct:
        totalSpent > 0 ? Math.round((totals[method].amount / totalSpent) * 100) : 0,
    }));
  }, [monthExpenses, totalSpent, language]);

  const sixMonthTrend = useMemo(() => {
    const keys = [-5, -4, -3, -2, -1, 0].map((d) => shiftMonth(selectedMonth, d));
    return keys.map((key) => {
      const spent = allExpenses
        .filter((e) => getMonthKey(e.date) === key)
        .reduce((sum, e) => sum + e.amount, 0);
      return {
        monthKey: key,
        label: formatShortMonthLabel(key, language),
        spent,
        isCurrent: key === selectedMonth,
      };
    });
  }, [allExpenses, selectedMonth, language]);

  const largestExpenses = useMemo(
    () =>
      monthExpenses
        .slice()
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 5),
    [monthExpenses]
  );

  const dailyBudgetGuideline =
    monthlyBudget > 0
      ? Math.round(monthlyBudget / getDaysInMonth(selectedMonth))
      : 0;

  const handleDownloadCsv = () => {
    exportMonthlyReportToCsv({
      expenses: monthExpenses,
      monthKey: selectedMonth,
      currency,
      language,
      householdName,
      monthlyBudget,
      categoryBudgets,
    });
    setCsvNotice(
      language === 'ur'
        ? `${formatMonthLabel(selectedMonth, 'ur')} کی CSV رپورٹ ڈاؤن لوڈ ہو گئی ہے۔`
        : `CSV report for ${formatMonthLabel(selectedMonth, 'en')} downloaded.`
    );
    setTimeout(() => setCsvNotice(''), 4000);
  };

  const handleAnalyzeMonth = async () => {
    setAnalysisLoading(true);
    setAnalysisError('');
    try {
      const resp = await fetch('/api/analyze-month', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          monthLabel: formatMonthLabel(selectedMonth, 'ur'),
          currency,
          monthlyBudget,
          totalSpent,
          prevMonthSpent,
          categories: categorySummary.map((c) => ({
            label: c.labelUr,
            spent: c.spent,
            budget: c.budget,
            count: c.count,
          })),
        }),
      });

      const data = (await resp.json()) as {
        encouragingSummary?: string;
        savingTips?: string[];
        error?: string;
      };

      if (!resp.ok) {
        throw new Error(data.error || 'Could not generate Urdu summary.');
      }

      setAnalysisResult({
        monthKey: selectedMonth,
        encouragingSummary: data.encouragingSummary ?? '',
        savingTips: Array.isArray(data.savingTips) ? data.savingTips : [],
      });
    } catch (err: unknown) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Unable to analyze this month right now.'
      );
    } finally {
      setAnalysisLoading(false);
    }
  };

  const activeAnalysis =
    analysisResult && analysisResult.monthKey === selectedMonth
      ? analysisResult
      : null;

  return (
    <div className="space-y-8 print-full">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-neutral-500">
            {householdName} · {t(language, 'closingStatement')}
          </p>
          <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
            {formatMonthLabel(selectedMonth, language)}{' '}
            {t(language, 'monthEndTitleSuffix')}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {t(language, 'monthEndSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <MonthSwitcher
            selectedMonth={selectedMonth}
            language={language}
            onChangeMonth={onChangeMonth}
          />
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={monthExpenses.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#6D2849] hover:bg-[#581F3B] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] focus-visible:ring-offset-2"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t(language, 'downloadCsv')}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t(language, 'printReport')}</span>
          </button>
        </div>
      </div>

      {csvNotice && (
        <div
          role="status"
          className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-[#15803D] no-print"
        >
          {csvNotice}
        </div>
      )}

      {/* Executive Month-End Strip */}
      <section
        aria-label="Month-end key metrics"
        className="bg-white border border-neutral-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200"
      >
        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'totalMonthSpend')}
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-neutral-900">
            {formatMoney(totalSpent, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {formatMoney(monthlyBudget, currency)} ({monthExpenses.length}{' '}
            {t(language, 'entriesWord')})
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'closingBalanceSavings')}
          </span>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num ${
              remaining < 0 ? 'text-[#B91C1C]' : 'text-[#15803D]'
            }`}
          >
            {formatMoney(remaining, currency)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            <span className="ltr-num font-mono">
              {formatMoney(savingsCategoryTotal, currency)}
            </span>{' '}
            · {t(language, 'plusSavingsLogged')}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'comparedTo')} {formatShortMonthLabel(prevMonthKey, language)}
          </span>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums ltr-num text-neutral-900">
            {prevMonthSpent === 0
              ? '—'
              : `${monthDelta > 0 ? '+' : ''}${formatMoney(monthDelta, currency)}`}
          </p>
          <p
            className={`mt-1 text-xs font-medium ${
              prevMonthSpent === 0
                ? 'text-neutral-500'
                : monthDelta <= 0
                  ? 'text-[#15803D]'
                  : 'text-[#B45309]'
            }`}
          >
            {prevMonthSpent === 0
              ? t(language, 'noPriorEntries')
              : monthDelta <= 0
                ? `${formatMoney(Math.abs(monthDelta), currency)} ${t(language, 'lowerThanLast')}`
                : `${formatMoney(monthDelta, currency)} ${t(language, 'higherThanLast')}`}
          </p>
        </div>

        <div className="p-5">
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'topCategoryPeak')}
          </span>
          <p className="mt-2 font-serif text-lg font-semibold text-neutral-900 truncate">
            {topCategory && topCategory.spent > 0
              ? topCategory.displayLabel
              : t(language, 'noEntriesShort')}
          </p>
          <p className="mt-1 text-xs text-neutral-500 tabular-nums">
            {highestSpendDay.amount > 0
              ? `${t(language, 'peakLabel')}: ${formatShortDate(highestSpendDay.date, language)} · ${formatMoney(highestSpendDay.amount, currency)}`
              : t(language, 'noEntriesShort')}
          </p>
        </div>
      </section>

      {/* Gemini Encouraging Urdu Analysis & Saving Tips */}
      <section
        aria-label="Urdu monthly analysis and saving tips"
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#6D2849]/10 text-[#6D2849] flex items-center justify-center shrink-0">
              <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-neutral-900">
                {language === 'ur'
                  ? 'گھریلو سہیلی — ماہانہ اردو تجزیہ اور بچت کے مشورے'
                  : 'Monthly Urdu Budget Analysis & Saving Tips'}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {language === 'ur'
                  ? 'اس مہینے کے اخراجات کا حوصلہ افزا خلاصہ اور اگلے مہینے کے لیے 3 عملی بچت کے طریقے حاصل کریں۔'
                  : 'Generate a short, encouraging Urdu review of this month’s spending with 3 practical saving tips.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeMonth}
            disabled={analysisLoading || monthExpenses.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#6D2849] hover:bg-[#581F3B] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 no-print"
          >
            {analysisLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>
                  {language === 'ur' ? 'تجزیہ تیار ہو رہا ہے...' : 'Analyzing...'}
                </span>
              </>
            ) : (
              <span>
                {activeAnalysis
                  ? language === 'ur'
                    ? 'تجزیہ دوبارہ تیار کریں'
                    : 'Refresh Urdu Summary'
                  : language === 'ur'
                    ? 'ماہانہ اردو تجزیہ حاصل کریں'
                    : 'Get Urdu Analysis & Tips'}
              </span>
            )}
          </button>
        </div>

        {analysisError && (
          <p role="alert" className="text-xs font-medium text-[#B91C1C]">
            {analysisError}
          </p>
        )}

        {activeAnalysis && (
          <div
            dir="rtl"
            className="pt-4 border-t border-neutral-200 space-y-4 text-right"
          >
            <p className="text-sm sm:text-base leading-relaxed text-neutral-900 font-medium">
              {activeAnalysis.encouragingSummary}
            </p>
            {activeAnalysis.savingTips.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-neutral-500">
                  بچت کے عملی مشورے
                </h3>
                <ol className="space-y-2">
                  {activeAnalysis.savingTips.map((tip, idx) => (
                    <li
                      key={`${idx}-${tip.slice(0, 16)}`}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-neutral-700 bg-[#F8F9FA] px-4 py-2.5 rounded-lg border border-neutral-200/80"
                    >
                      <span className="font-mono text-xs font-semibold text-[#6D2849] mt-0.5 shrink-0">
                        0{idx + 1}.
                      </span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Primary Section: Spending Summary by Category */}
      <section
        aria-label="Spending summary by category"
        className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
      >
        <div className="px-6 py-5 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-neutral-900">
              {t(language, 'categorySummaryTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {t(language, 'categorySummarySubtitle')}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-neutral-500">
            {categorySummary.filter((c) => c.spent > 0).length}{' '}
            {t(language, 'activeCategories')}
          </span>
        </div>

        {/* Category Visual Chart */}
        {totalSpent > 0 && (
          <div dir="ltr" className="px-6 pt-5 pb-2 border-b border-neutral-100">
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categorySummary.filter((c) => c.spent > 0 || c.budget > 0)}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke="#E5E7EB"
                  />
                  <XAxis
                    type="number"
                    tick={{
                      fontSize: 11,
                      fill: '#6B7280',
                      fontFamily: 'JetBrains Mono',
                    }}
                    tickFormatter={(v) => formatMoney(Number(v), currency)}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={120}
                    tick={{ fontSize: 12, fill: '#374151', fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#F3F4F6' }}
                    formatter={(value) => [
                      formatMoney(Number(value ?? 0), currency),
                      t(language, 'actualSpentCol'),
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="spent" radius={[0, 4, 4, 0]} barSize={18}>
                    {categorySummary
                      .filter((c) => c.spent > 0 || c.budget > 0)
                      .map((entry) => (
                        <Cell key={entry.id} fill={entry.chartColor} />
                      ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Detailed Category Closing Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-[#F3F5F4] border-b border-neutral-200 text-xs font-medium text-neutral-600">
                <th className="py-3 px-6 text-start">{t(language, 'categoryLabel')}</th>
                <th className="py-3 px-4 text-end">{t(language, 'budgetedCol')}</th>
                <th className="py-3 px-4 text-end">{t(language, 'actualSpentCol')}</th>
                <th className="py-3 px-4 text-end">{t(language, 'shareCol')}</th>
                <th className="py-3 px-6 text-end">{t(language, 'statusVarianceCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {categorySummary.map((row) => {
                const isOver = row.budget > 0 && row.spent > row.budget;
                const isNear = !isOver && row.utilizationPct >= 80 && row.spent > 0;
                const barWidth = Math.min(100, row.utilizationPct);

                return (
                  <tr
                    key={row.id}
                    onClick={() => onInspectCategory(row.id)}
                    className="hover:bg-neutral-50 cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-6">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: row.chartColor }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-neutral-900 group-hover:text-[#6D2849] transition-colors">
                              {row.displayLabel}
                            </span>
                            <ArrowUpRight
                              className="w-3.5 h-3.5 text-neutral-300 group-hover:text-[#6D2849] transition-colors no-print"
                              aria-hidden="true"
                            />
                          </div>
                          <span className="text-xs text-neutral-500 tabular-nums">
                            {row.count} {t(language, 'entriesWord')}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-end font-mono text-xs tabular-nums ltr-num text-neutral-600">
                      {formatMoney(row.budget, currency)}
                    </td>

                    <td className="py-3.5 px-4 text-end font-mono font-semibold tabular-nums ltr-num text-neutral-900">
                      {formatMoney(row.spent, currency)}
                    </td>

                    <td className="py-3.5 px-4 text-end">
                      <div className="inline-flex flex-col items-end gap-1">
                        <span className="font-mono text-xs tabular-nums ltr-num text-neutral-700">
                          {row.sharePct.toFixed(1)}%
                        </span>
                        <div className="w-20 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: isOver
                                ? '#B91C1C'
                                : isNear
                                  ? '#B45309'
                                  : row.chartColor,
                            }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-6 text-end">
                      <span
                        className={`text-xs font-medium tabular-nums ${
                          row.spent === 0
                            ? 'text-neutral-400'
                            : isOver
                              ? 'text-[#B91C1C]'
                              : isNear
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                        }`}
                      >
                        {row.spent === 0
                          ? t(language, 'noSpend')
                          : isOver
                            ? `${t(language, 'overByWord')} ${formatMoney(Math.abs(row.variance), currency)}`
                            : `${t(language, 'savedWord')} ${formatMoney(row.variance, currency)}`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#F3F5F4] border-t border-neutral-200 font-semibold text-sm">
                <td className="py-3.5 px-6 text-neutral-900">
                  {t(language, 'totalSummaryRow')}
                </td>
                <td className="py-3.5 px-4 text-end font-mono text-xs tabular-nums ltr-num text-neutral-700">
                  {formatMoney(
                    categorySummary.reduce((s, r) => s + r.budget, 0),
                    currency
                  )}
                </td>
                <td className="py-3.5 px-4 text-end font-mono tabular-nums ltr-num text-neutral-900">
                  {formatMoney(totalSpent, currency)}
                </td>
                <td className="py-3.5 px-4 text-end font-mono text-xs tabular-nums ltr-num text-neutral-700">
                  100%
                </td>
                <td className="py-3.5 px-6 text-end text-xs font-medium tabular-nums text-neutral-700">
                  {remaining >= 0
                    ? `${t(language, 'savedWord')} ${formatMoney(remaining, currency)}`
                    : `${t(language, 'overByWord')} ${formatMoney(Math.abs(remaining), currency)}`}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Two-Column Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label="Daily spending chart"
          className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col"
        >
          <div className="flex items-baseline justify-between gap-2 mb-5">
            <div>
              <h2 className="font-serif text-lg font-semibold text-neutral-900">
                {t(language, 'dailyCadenceTitle')}
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                {t(language, 'dailyCadenceSubtitle')}
              </p>
            </div>
            {dailyBudgetGuideline > 0 && (
              <span className="text-xs font-mono tabular-nums text-neutral-500">
                {t(language, 'dailyTarget')}:{' '}
                <span className="ltr-num">
                  {formatMoney(dailyBudgetGuideline, currency)}
                </span>
              </span>
            )}
          </div>

          <div dir="ltr" className="h-60 w-full mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dailyChartData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E5E7EB"
                />
                <XAxis
                  dataKey="day"
                  tick={{
                    fontSize: 10,
                    fill: '#6B7280',
                    fontFamily: 'JetBrains Mono',
                  }}
                  interval={2}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{
                    fontSize: 10,
                    fill: '#6B7280',
                    fontFamily: 'JetBrains Mono',
                  }}
                  tickFormatter={(v) =>
                    v === 0 ? '0' : `${Math.round(Number(v) / 1000)}k`
                  }
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F3F4F6' }}
                  labelFormatter={(day) =>
                    `${day} ${formatMonthLabel(selectedMonth, language)}`
                  }
                  formatter={(value) => [
                    formatMoney(Number(value ?? 0), currency),
                    t(language, 'totalSpent'),
                  ]}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                {dailyBudgetGuideline > 0 && (
                  <ReferenceLine
                    y={dailyBudgetGuideline}
                    stroke="#6D2849"
                    strokeDasharray="4 4"
                    strokeOpacity={0.55}
                  />
                )}
                <Bar
                  dataKey="amount"
                  fill="#6D2849"
                  radius={[3, 3, 0, 0]}
                  maxBarSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section
          aria-label="Payment mode reconciliation"
          className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between gap-6"
        >
          <div>
            <h2 className="font-serif text-lg font-semibold text-neutral-900">
              {t(language, 'reconciliationTitle')}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {t(language, 'reconciliationSubtitle')}
            </p>

            <div className="mt-4 divide-y divide-neutral-100">
              {paymentBreakdown.map((pm) => (
                <div
                  key={pm.method}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {pm.label}
                    </p>
                    <p className="text-xs text-neutral-500 tabular-nums">
                      {pm.count} {t(language, 'transactionsWord')} · {pm.sharePct}%
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums ltr-num text-neutral-900">
                    {formatMoney(pm.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-200">
            <h3 className="text-xs font-semibold text-neutral-700 mb-3">
              {t(language, 'sixMonthTrend')}
            </h3>
            <div dir="ltr" className="h-28 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={sixMonthTrend}
                  margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
                >
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatMoney(Number(value ?? 0), currency),
                      t(language, 'totalSpent'),
                    ]}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E5E7EB',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="spent" radius={[3, 3, 0, 0]} maxBarSize={28}>
                    {sixMonthTrend.map((m) => (
                      <Cell
                        key={m.monthKey}
                        fill={m.isCurrent ? '#6D2849' : '#CBD5E1'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Row: Top 5 Expenses & Reflection Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label="Largest expenses this month"
          className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-6"
        >
          <h2 className="font-serif text-lg font-semibold text-neutral-900">
            {t(language, 'top5Title')}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {t(language, 'top5Subtitle')}
          </p>

          {largestExpenses.length === 0 ? (
            <p className="mt-6 text-sm text-neutral-500">
              {t(language, 'noEntriesForMonth')}
            </p>
          ) : (
            <ol className="mt-4 divide-y divide-neutral-100">
              {largestExpenses.map((exp, idx) => (
                <li
                  key={exp.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-xs text-neutral-400 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-900 truncate">
                        {exp.title}
                      </p>
                      <p className="text-xs text-neutral-500">
                        {getCategoryLabel(exp.category, language)} ·{' '}
                        {formatShortDate(exp.date, language)} ·{' '}
                        {getPaymentMethodLabel(exp.paymentMethod, language)}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums ltr-num text-neutral-900 shrink-0">
                    {formatMoney(exp.amount, currency)}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section
          aria-label="Month-end personal notes"
          className="lg:col-span-6 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col"
        >
          <h2 className="font-serif text-lg font-semibold text-neutral-900">
            {t(language, 'reflectionTitle')}
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            {t(language, 'reflectionSubtitle')}
          </p>
          <textarea
            aria-label="Month-end reflection notes"
            rows={6}
            value={reflection}
            onChange={(e) => onUpdateReflection(selectedMonth, e.target.value)}
            placeholder={t(language, 'reflectionPlaceholder')}
            className="mt-4 flex-1 w-full p-3.5 text-sm leading-relaxed text-neutral-800 bg-neutral-50 border border-neutral-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#6D2849] resize-none"
          />
        </section>
      </div>
    </div>
  );
}
