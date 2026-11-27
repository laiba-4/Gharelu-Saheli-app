import { useState, useMemo, useCallback, useEffect } from 'react';
import { ActiveView, CategoryId, Expense } from './types/budget';
import { useBudgetStore } from './hooks/useBudgetStore';
import { getCurrentMonthKey, getMonthKey } from './utils/formatters';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DailyLedgerView } from './components/DailyLedgerView';
import { MonthEndReviewView } from './components/MonthEndReviewView';
import { BudgetsGullakView } from './components/BudgetsGullakView';
import { FixedBillsView } from './components/FixedBillsView';
import { VoiceSaheliView } from './components/VoiceSaheliView';
import { MarketRatesView } from './components/MarketRatesView';
import { ExpenseModal } from './components/ExpenseModal';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const {
    state,
    user,
    authError,
    syncError,
    signInWithGoogle,
    signOutUser,
    addExpense,
    updateExpense,
    deleteExpense,
    updateCategoryBudget,
    updatePreferences,
    updateReflection,
    addRecurringBill,
    deleteRecurringBill,
    toggleBillPaid,
    addSavingsGoal,
    contributeToGoal,
    deleteSavingsGoal,
    clearAllExpenses,
    restoreSampleData,
    importBackupJson,
  } = useBudgetStore();

  const language = state.preferences.language;

  // Keep HTML dir and lang attributes synchronized with Urdu (RTL) / English (LTR)
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
  }, [language]);

  const [activeView, setActiveView] = useState<ActiveView>('ledger');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [drilldownCategory, setDrilldownCategory] = useState<CategoryId | 'all'>(
    'all'
  );

  const monthExpenses = useMemo(
    () => state.expenses.filter((e) => getMonthKey(e.date) === selectedMonth),
    [state.expenses, selectedMonth]
  );

  const monthSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const pendingBillsCount = useMemo(
    () =>
      state.recurringBills.filter((b) => !b.paidMonths[selectedMonth]).length,
    [state.recurringBills, selectedMonth]
  );

  const handleOpenAddExpense = useCallback(() => {
    setEditingExpense(null);
    setExpenseModalOpen(true);
  }, []);

  const handleEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setExpenseModalOpen(true);
  }, []);

  const handleSaveExpense = useCallback(
    (data: Omit<Expense, 'id' | 'createdAt'>, editingId?: string) => {
      if (editingId) {
        updateExpense(editingId, data);
      } else {
        addExpense(data);
      }
      const entryMonth = getMonthKey(data.date);
      if (entryMonth !== selectedMonth) {
        setSelectedMonth(entryMonth);
      }
    },
    [addExpense, updateExpense, selectedMonth]
  );

  const handleQuickAddExpense = useCallback(
    (data: Omit<Expense, 'id' | 'createdAt'>) => {
      addExpense(data);
      const entryMonth = getMonthKey(data.date);
      if (entryMonth !== selectedMonth) {
        setSelectedMonth(entryMonth);
      }
    },
    [addExpense, selectedMonth]
  );

  const handleInspectCategory = useCallback((category: CategoryId) => {
    setDrilldownCategory(category);
    setActiveView('ledger');
  }, []);

  const handleClearDrilldown = useCallback(() => {
    setDrilldownCategory('all');
  }, []);

  return (
    <div
      dir={language === 'ur' ? 'rtl' : 'ltr'}
      className="min-h-screen flex bg-[#F8F9FA] text-[#111827]"
    >
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        selectedMonth={selectedMonth}
        monthSpent={monthSpent}
        monthlyBudget={state.preferences.monthlyBudget}
        currency={state.preferences.currency}
        language={language}
        onToggleLanguage={(lang) => updatePreferences({ language: lang })}
        ownerName={user?.displayName || state.preferences.ownerName}
        householdName={state.preferences.householdName}
        pendingBillsCount={pendingBillsCount}
        isSignedIn={Boolean(user)}
        userPhotoUrl={user?.photoURL}
        onSignIn={() => void signInWithGoogle()}
        onSignOut={() => void signOutUser()}
        onOpenSettings={() => setSettingsOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          householdName={state.preferences.householdName}
          activeView={activeView}
          language={language}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenAddExpense={handleOpenAddExpense}
        />

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {(authError || syncError) && (
            <div
              role="alert"
              className="mb-6 px-4 py-3 bg-amber-50 border border-amber-200 rounded-lg text-xs font-medium text-[#92400E] no-print"
            >
              {authError || syncError}
            </div>
          )}

          {activeView === 'ledger' && (
            <DailyLedgerView
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              monthExpenses={monthExpenses}
              monthlyBudget={state.preferences.monthlyBudget}
              currency={state.preferences.currency}
              language={language}
              initialCategoryFilter={drilldownCategory}
              onClearInitialCategoryFilter={handleClearDrilldown}
              onQuickAdd={handleQuickAddExpense}
              onEditExpense={handleEditExpense}
              onDeleteExpense={deleteExpense}
              onOpenAddModal={handleOpenAddExpense}
              onGoToMonthEnd={() => setActiveView('month-end')}
              onGoToBudgets={() => setActiveView('budgets')}
            />
          )}

          {activeView === 'month-end' && (
            <MonthEndReviewView
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              allExpenses={state.expenses}
              monthExpenses={monthExpenses}
              monthlyBudget={state.preferences.monthlyBudget}
              categoryBudgets={state.categoryBudgets}
              currency={state.preferences.currency}
              language={language}
              householdName={state.preferences.householdName}
              reflection={state.reflections[selectedMonth] ?? ''}
              onUpdateReflection={updateReflection}
              onInspectCategory={handleInspectCategory}
            />
          )}

          {activeView === 'budgets' && (
            <BudgetsGullakView
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              monthExpenses={monthExpenses}
              monthlyBudget={state.preferences.monthlyBudget}
              categoryBudgets={state.categoryBudgets}
              savingsGoals={state.savingsGoals}
              currency={state.preferences.currency}
              language={language}
              onUpdateMonthlyBudget={(amount) =>
                updatePreferences({ monthlyBudget: amount })
              }
              onUpdateCategoryBudget={updateCategoryBudget}
              onAddSavingsGoal={addSavingsGoal}
              onContributeGoal={contributeToGoal}
              onDeleteGoal={deleteSavingsGoal}
            />
          )}

          {activeView === 'bills' && (
            <FixedBillsView
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              bills={state.recurringBills}
              currency={state.preferences.currency}
              language={language}
              onToggleBillPaid={toggleBillPaid}
              onAddBill={addRecurringBill}
              onDeleteBill={deleteRecurringBill}
            />
          )}

          {activeView === 'voice' && (
            <VoiceSaheliView
              language={language}
              currency={state.preferences.currency}
              selectedMonth={selectedMonth}
              monthExpenses={monthExpenses}
              monthlyBudget={state.preferences.monthlyBudget}
              onVoiceRecordExpense={handleQuickAddExpense}
            />
          )}

          {activeView === 'market' && <MarketRatesView language={language} />}
        </main>
      </div>

      <ExpenseModal
        open={expenseModalOpen}
        editingExpense={editingExpense}
        selectedMonth={selectedMonth}
        currency={state.preferences.currency}
        language={language}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveExpense}
      />

      <SettingsModal
        open={settingsOpen}
        state={state}
        onClose={() => setSettingsOpen(false)}
        onSavePreferences={updatePreferences}
        onClearExpenses={clearAllExpenses}
        onRestoreSample={restoreSampleData}
        onImportBackup={importBackupJson}
      />
    </div>
  );
}
