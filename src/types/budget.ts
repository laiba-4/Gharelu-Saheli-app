export type CurrencyCode = 'PKR' | 'INR' | 'BDT' | 'USD' | 'GBP' | 'AED';

export type LanguageCode = 'ur' | 'en';

export type PaymentMethod = 'cash' | 'upi' | 'card';

export type CategoryId =
  | 'food'
  | 'rent'
  | 'utilities'
  | 'shopping'
  | 'savings'
  | 'domestic_help'
  | 'health'
  | 'education'
  | 'family_misc';

export type ActiveView =
  | 'ledger'
  | 'month-end'
  | 'budgets'
  | 'bills'
  | 'voice'
  | 'market';

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  labelUr: string;
  description: string;
  descriptionUr: string;
  chartColor: string;
  defaultBudget: number;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  amount: number;
  category: CategoryId;
  paymentMethod: PaymentMethod;
  note?: string;
  createdAt: string;
}

export interface RecurringBill {
  id: string;
  name: string;
  category: CategoryId;
  amount: number;
  dueDay: number; // 1 - 31
  paymentMethod: PaymentMethod;
  paidMonths: Record<string, { paidOn: string; expenseId?: string }>;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  note?: string;
  updatedAt: string;
}

export interface UserPreferences {
  ownerName: string;
  householdName: string;
  currency: CurrencyCode;
  language: LanguageCode;
  monthlyBudget: number;
}

export interface BudgetState {
  preferences: UserPreferences;
  expenses: Expense[];
  categoryBudgets: Record<CategoryId, number>;
  recurringBills: RecurringBill[];
  savingsGoals: SavingsGoal[];
  reflections: Record<string, string>; // YYYY-MM -> note
}

export interface QuickPreset {
  label: string;
  labelUr: string;
  title: string;
  titleUr: string;
  category: CategoryId;
  amount: number;
  paymentMethod: PaymentMethod;
}
