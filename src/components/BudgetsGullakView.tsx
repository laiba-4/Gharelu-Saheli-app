import { useState, useMemo, FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  CategoryId,
  CurrencyCode,
  Expense,
  LanguageCode,
  SavingsGoal,
} from '../types/budget';
import {
  CATEGORIES,
  getCategoryDesc,
  getCategoryLabel,
} from '../data/categories';
import { t } from '../data/i18n';
import {
  formatMoney,
  formatMonthLabel,
  getCurrencyMeta,
} from '../utils/formatters';
import { MonthSwitcher } from './MonthSwitcher';

interface BudgetsGullakViewProps {
  selectedMonth: string;
  onChangeMonth: (monthKey: string) => void;
  monthExpenses: Expense[];
  monthlyBudget: number;
  categoryBudgets: Record<CategoryId, number>;
  savingsGoals: SavingsGoal[];
  currency: CurrencyCode;
  language: LanguageCode;
  onUpdateMonthlyBudget: (amount: number) => void;
  onUpdateCategoryBudget: (category: CategoryId, amount: number) => void;
  onAddSavingsGoal: (goal: Omit<SavingsGoal, 'id' | 'updatedAt'>) => void;
  onContributeGoal: (goalId: string, delta: number) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function BudgetsGullakView({
  selectedMonth,
  onChangeMonth,
  monthExpenses,
  monthlyBudget,
  categoryBudgets,
  savingsGoals,
  currency,
  language,
  onUpdateMonthlyBudget,
  onUpdateCategoryBudget,
  onAddSavingsGoal,
  onContributeGoal,
  onDeleteGoal,
}: BudgetsGullakViewProps) {
  const [editingOverall, setEditingOverall] = useState(false);
  const [overallDraft, setOverallDraft] = useState(String(monthlyBudget));

  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalInitial, setGoalInitial] = useState('');
  const [goalNote, setGoalNote] = useState('');
  const [customDeposits, setCustomDeposits] = useState<Record<string, string>>({});

  const currencyMeta = getCurrencyMeta(currency);

  const spentByCategory = useMemo(() => {
    const map: Record<CategoryId, number> = {} as Record<CategoryId, number>;
    for (const c of CATEGORIES) map[c.id] = 0;
    for (const e of monthExpenses) {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    }
    return map;
  }, [monthExpenses]);

  const totalCategoryAllocated = useMemo(
    () => CATEGORIES.reduce((sum, c) => sum + (categoryBudgets[c.id] ?? 0), 0),
    [categoryBudgets]
  );

  const totalGoalSaved = useMemo(
    () => savingsGoals.reduce((sum, g) => sum + g.savedAmount, 0),
    [savingsGoals]
  );

  const handleSaveOverall = (e: FormEvent) => {
    e.preventDefault();
    const num = Math.max(0, Math.round(Number(overallDraft) || 0));
    onUpdateMonthlyBudget(num);
    setEditingOverall(false);
  };

  const handleCreateGoal = (e: FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    const initial = Math.max(0, Number(goalInitial) || 0);
    if (!goalName.trim() || !Number.isFinite(target) || target <= 0) return;

    onAddSavingsGoal({
      name: goalName.trim(),
      targetAmount: Math.round(target),
      savedAmount: Math.round(initial),
      note: goalNote.trim() || undefined,
    });

    setGoalName('');
    setGoalTarget('');
    setGoalInitial('');
    setGoalNote('');
    setShowGoalForm(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900">
            {t(language, 'budgetsTitle')}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {t(language, 'budgetsSubtitle')}
          </p>
        </div>
        <MonthSwitcher
          selectedMonth={selectedMonth}
          language={language}
          onChangeMonth={onChangeMonth}
        />
      </div>

      {/* Overall Monthly Household Allowance Strip */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-medium text-neutral-500">
            {t(language, 'householdAllowance')}
          </span>
          {editingOverall ? (
            <form onSubmit={handleSaveOverall} className="mt-2 flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="1000"
                value={overallDraft}
                onChange={(e) => setOverallDraft(e.target.value)}
                aria-label="Overall monthly budget"
                className="w-40 px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ltr-num text-neutral-900 border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg"
              >
                {t(language, 'saveBtn')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOverallDraft(String(monthlyBudget));
                  setEditingOverall(false);
                }}
                className="px-3 py-2 text-xs font-medium text-neutral-600 bg-neutral-100 hover:bg-neutral-200 rounded-lg"
              >
                {t(language, 'cancelBtn')}
              </button>
            </form>
          ) : (
            <div className="mt-1 flex items-baseline gap-3">
              <p className="font-mono text-3xl font-semibold tabular-nums ltr-num text-neutral-900">
                {formatMoney(monthlyBudget, currency)}
              </p>
              <button
                type="button"
                onClick={() => {
                  setOverallDraft(String(monthlyBudget));
                  setEditingOverall(true);
                }}
                className="text-xs font-medium text-[#6D2849] hover:underline"
              >
                {t(language, 'editAllowance')}
              </button>
            </div>
          )}
          <p className="mt-1.5 text-xs text-neutral-500 tabular-nums">
            {t(language, 'sumOfCategories')}:{' '}
            <span className="ltr-num font-mono">
              {formatMoney(totalCategoryAllocated, currency)}
            </span>
            {totalCategoryAllocated !== monthlyBudget && (
              <>
                {' '}·{' '}
                <button
                  type="button"
                  onClick={() => onUpdateMonthlyBudget(totalCategoryAllocated)}
                  className="text-[#6D2849] font-medium hover:underline"
                >
                  {t(language, 'matchAllowance')}
                </button>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-8 md:border-s md:border-neutral-200 md:ps-8">
          <div>
            <span className="text-xs font-medium text-neutral-500">
              {t(language, 'totalGullakSavings')}
            </span>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums ltr-num text-[#15803D]">
              {formatMoney(totalGoalSaved, currency)}
            </p>
            <p className="text-xs text-neutral-500">
              {savingsGoals.length} {t(language, 'savingsJarsWord')}
            </p>
          </div>
        </div>
      </section>

      {/* Editable Category Limits Table */}
      <section className="bg-white border border-neutral-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-neutral-200">
          <h2 className="font-serif text-xl font-semibold text-neutral-900">
            {t(language, 'categoryLimitsTitle')}
          </h2>
          <p className="mt-0.5 text-xs text-neutral-500">
            {t(language, 'categoryLimitsSubtitle')} ({formatMonthLabel(selectedMonth, language)})
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-[#F3F5F4] border-b border-neutral-200 text-xs font-medium text-neutral-600">
                <th className="py-3 px-6 text-start">{t(language, 'categoryLabel')}</th>
                <th className="py-3 px-4 text-end">
                  {t(language, 'monthlyLimitCol')} ({currencyMeta.symbol.trim()})
                </th>
                <th className="py-3 px-4 text-end">{t(language, 'spentInCol')}</th>
                <th className="py-3 px-6 text-end">{t(language, 'statusCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-sm">
              {CATEGORIES.map((cat) => {
                const limit = categoryBudgets[cat.id] ?? 0;
                const spent = spentByCategory[cat.id] ?? 0;
                const pct =
                  limit > 0
                    ? Math.round((spent / limit) * 100)
                    : spent > 0
                      ? 100
                      : 0;
                const isOver = limit > 0 && spent > limit;
                const isNear = !isOver && pct >= 80 && spent > 0;

                return (
                  <tr key={cat.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-start gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-sm mt-1.5 shrink-0"
                          style={{ backgroundColor: cat.chartColor }}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-medium text-neutral-900">
                            {getCategoryLabel(cat.id, language)}
                          </p>
                          <p className="text-xs text-neutral-500 mt-0.5">
                            {getCategoryDesc(cat.id, language)}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-end">
                      <input
                        type="number"
                        min="0"
                        step="500"
                        aria-label={`Monthly limit for ${cat.label}`}
                        value={limit}
                        onChange={(e) =>
                          onUpdateCategoryBudget(
                            cat.id,
                            Math.max(0, Math.round(Number(e.target.value) || 0))
                          )
                        }
                        className="w-28 px-2.5 py-1.5 text-end font-mono text-sm tabular-nums ltr-num text-neutral-900 bg-white border border-neutral-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                      />
                    </td>

                    <td className="py-4 px-4 text-end">
                      <p className="font-mono text-sm font-semibold tabular-nums ltr-num text-neutral-900">
                        {formatMoney(spent, currency)}
                      </p>
                      <div className="mt-1.5 ms-auto w-24 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, pct)}%`,
                            backgroundColor: isOver
                              ? '#B91C1C'
                              : isNear
                                ? '#B45309'
                                : cat.chartColor,
                          }}
                        />
                      </div>
                    </td>

                    <td className="py-4 px-6 text-end whitespace-nowrap">
                      <p
                        className={`text-xs font-semibold tabular-nums ${
                          isOver
                            ? 'text-[#B91C1C]'
                            : isNear
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                        }`}
                      >
                        {isOver
                          ? `${t(language, 'exceededWord')} (${pct}%)`
                          : isNear
                            ? `${t(language, 'nearLimitWord')} (${pct}%)`
                            : `${t(language, 'onTrackWord')} (${pct}%)`}
                      </p>
                      <p className="text-xs text-neutral-500 font-mono tabular-nums ltr-num mt-0.5">
                        {isOver
                          ? `${t(language, 'overByWord')} ${formatMoney(spent - limit, currency)}`
                          : `${formatMoney(Math.max(0, limit - spent), currency)} ${t(language, 'leftLabel')}`}
                      </p>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Personal Gullak & Savings Goals */}
      <section className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-neutral-900">
              {t(language, 'gullakTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-neutral-500">
              {t(language, 'gullakSubtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowGoalForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t(language, 'newSavingsJar')}</span>
          </button>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleCreateGoal}
            className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end"
          >
            <div className="lg:col-span-4">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t(language, 'goalNameLabel')}
              </label>
              <input
                type="text"
                required
                placeholder={
                  language === 'ur'
                    ? 'مثلاً عید شاپنگ یا ایمرجنسی فنڈ'
                    : 'e.g., Family Holiday Fund'
                }
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t(language, 'targetLabel')} ({currencyMeta.symbol.trim()})
              </label>
              <input
                type="number"
                required
                min="100"
                placeholder="50000"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums ltr-num bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t(language, 'savedSoFarLabel')}
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={goalInitial}
                onChange={(e) => setGoalInitial(e.target.value)}
                className="w-full h-9 px-3 text-sm font-mono tabular-nums ltr-num bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
            </div>
            <div className="lg:col-span-3">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                {t(language, 'shortNoteOptional')}
              </label>
              <input
                type="text"
                placeholder={language === 'ur' ? 'ماہانہ منصوبہ' : 'Monthly plan'}
                value={goalNote}
                onChange={(e) => setGoalNote(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
              />
            </div>
            <div className="lg:col-span-1">
              <button
                type="submit"
                className="w-full h-9 px-3 text-xs font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg"
              >
                {t(language, 'addBtn')}
              </button>
            </div>
          </form>
        )}

        {savingsGoals.length === 0 ? (
          <p className="text-sm text-neutral-500 py-6">
            {t(language, 'noEntriesForMonth')}
          </p>
        ) : (
          <div className="divide-y divide-neutral-200 border-t border-neutral-200">
            {savingsGoals.map((goal) => {
              const pct =
                goal.targetAmount > 0
                  ? Math.min(
                      100,
                      Math.round((goal.savedAmount / goal.targetAmount) * 100)
                    )
                  : 0;
              const depositVal = customDeposits[goal.id] ?? '';
              return (
                <div
                  key={goal.id}
                  className="py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="text-sm font-semibold text-neutral-900 truncate">
                        {goal.name}
                      </h3>
                      <span className="font-mono text-xs tabular-nums ltr-num text-neutral-600 shrink-0">
                        {formatMoney(goal.savedAmount, currency)} /{' '}
                        {formatMoney(goal.targetAmount, currency)} ({pct}%)
                      </span>
                    </div>
                    {goal.note && (
                      <p className="text-xs text-neutral-500 mt-0.5">{goal.note}</p>
                    )}
                    <div className="mt-2.5 h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#15803D] rounded-full transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onContributeGoal(goal.id, 1000)}
                      className="px-2.5 py-1.5 text-xs font-mono font-medium ltr-num text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md whitespace-nowrap"
                    >
                      +{formatMoney(1000, currency)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onContributeGoal(goal.id, 5000)}
                      className="px-2.5 py-1.5 text-xs font-mono font-medium ltr-num text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-md whitespace-nowrap"
                    >
                      +{formatMoney(5000, currency)}
                    </button>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const num = Number(depositVal);
                        if (Number.isFinite(num) && num !== 0) {
                          onContributeGoal(goal.id, Math.round(num));
                          setCustomDeposits((prev) => ({ ...prev, [goal.id]: '' }));
                        }
                      }}
                      className="inline-flex items-center gap-1"
                    >
                      <input
                        type="number"
                        placeholder={t(language, 'customPlaceholder')}
                        aria-label={`Add custom amount to ${goal.name}`}
                        value={depositVal}
                        onChange={(e) =>
                          setCustomDeposits((prev) => ({
                            ...prev,
                            [goal.id]: e.target.value,
                          }))
                        }
                        className="w-20 h-8 px-2 text-xs font-mono tabular-nums ltr-num bg-white border border-neutral-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#6D2849]"
                      />
                      <button
                        type="submit"
                        className="h-8 px-2.5 text-xs font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-md"
                      >
                        {t(language, 'addBtn')}
                      </button>
                    </form>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(goal.id)}
                      aria-label={`Delete ${goal.name}`}
                      className="p-2 text-neutral-400 hover:text-[#B91C1C] hover:bg-red-50 rounded-md transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
