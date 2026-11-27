import {
  CATEGORIES,
  CURRENCIES,
  getCategoryLabel,
  getPaymentMethodLabel,
} from '../data/categories';
import {
  CategoryId,
  CurrencyCode,
  Expense,
  LanguageCode,
} from '../types/budget';

export function getCurrencyMeta(code: CurrencyCode) {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function formatMoney(amount: number, currency: CurrencyCode = 'PKR'): string {
  const meta = getCurrencyMeta(currency);
  const absVal = Math.abs(amount);
  const formatted = new Intl.NumberFormat(meta.locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(absVal));
  const prefix = amount < 0 ? '-' : '';
  return `${prefix}${meta.symbol}${formatted}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function getCurrentDateISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getCurrentDateISO().slice(0, 7);
}

export function shiftMonth(monthKey: string, deltaMonths: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + deltaMonths, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

const URDU_MONTHS = [
  'جنوری',
  'فروری',
  'مارچ',
  'اپریل',
  'مئی',
  'جون',
  'جولائی',
  'اگست',
  'ستمبر',
  'اکتوبر',
  'نومبر',
  'دسمبر',
];

const URDU_WEEKDAYS = [
  'اتوار',
  'پیر',
  'منگل',
  'بدھ',
  'جمعرات',
  'جمعہ',
  'ہفتہ',
];

export function formatMonthLabel(monthKey: string, lang: LanguageCode = 'ur'): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = Number(mStr) - 1;
  if (lang === 'ur') {
    return `${URDU_MONTHS[mIdx] ?? mStr} ${yStr}`;
  }
  const date = new Date(Number(yStr), mIdx, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatShortMonthLabel(
  monthKey: string,
  lang: LanguageCode = 'ur'
): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = Number(mStr) - 1;
  if (lang === 'ur') {
    return `${URDU_MONTHS[mIdx] ?? mStr} ${yStr.slice(2)}`;
  }
  const date = new Date(Number(yStr), mIdx, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export function formatDateHeading(
  dateStr: string,
  lang: LanguageCode = 'ur'
): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (lang === 'ur') {
    const weekday = URDU_WEEKDAYS[date.getDay()] ?? '';
    const month = URDU_MONTHS[m - 1] ?? '';
    return `${weekday}، ${d} ${month} ${y}`;
  }
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDate(
  dateStr: string,
  lang: LanguageCode = 'ur'
): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (lang === 'ur') {
    const month = URDU_MONTHS[m - 1] ?? '';
    return `${d} ${month}`;
  }
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
  });
}

export function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  return new Date(Number(yStr), Number(mStr), 0).getDate();
}

export function getDefaultDateForMonth(monthKey: string): string {
  const today = getCurrentDateISO();
  if (today.startsWith(monthKey)) {
    return today;
  }
  const days = getDaysInMonth(monthKey);
  const todayDay = Math.min(Number(today.slice(8, 10)), days);
  return `${monthKey}-${String(todayDay).padStart(2, '0')}`;
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function exportMonthlyReportToCsv(params: {
  expenses: Expense[];
  monthKey: string;
  currency: CurrencyCode;
  language: LanguageCode;
  householdName: string;
  monthlyBudget: number;
  categoryBudgets: Record<CategoryId, number>;
}) {
  const {
    expenses,
    monthKey,
    currency,
    language,
    householdName,
    monthlyBudget,
    categoryBudgets,
  } = params;

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  const remaining = monthlyBudget - totalSpent;

  const lines: string[] = [];

  // Report Header Metadata
  lines.push(
    [
      escapeCsvCell('Gharelu Saheli — Monthly Expense Report'),
      escapeCsvCell(householdName),
      escapeCsvCell(formatMonthLabel(monthKey, language)),
      escapeCsvCell(`Currency: ${currency}`),
    ].join(',')
  );
  lines.push(
    [
      escapeCsvCell('Monthly Budget'),
      String(monthlyBudget),
      escapeCsvCell('Total Spent'),
      String(totalSpent),
      escapeCsvCell('Remaining Balance'),
      String(remaining),
    ].join(',')
  );
  lines.push('');

  // Section 1: Category Summary
  lines.push(
    [
      'Category Summary',
      `Budgeted (${currency})`,
      `Actual Spent (${currency})`,
      'Share (%)',
      `Variance (${currency})`,
      'Entries',
    ].join(',')
  );

  for (const cat of CATEGORIES) {
    const catExpenses = expenses.filter((e) => e.category === cat.id);
    const spent = catExpenses.reduce((sum, e) => sum + e.amount, 0);
    const budget = categoryBudgets[cat.id] ?? 0;
    const share = totalSpent > 0 ? ((spent / totalSpent) * 100).toFixed(1) : '0.0';
    const variance = budget - spent;
    lines.push(
      [
        escapeCsvCell(getCategoryLabel(cat.id, language)),
        String(budget),
        String(spent),
        `${share}%`,
        String(variance),
        String(catExpenses.length),
      ].join(',')
    );
  }

  lines.push('');

  // Section 2: Itemized Daily Expenses
  lines.push(
    [
      'Date',
      'Item Description',
      'Category',
      'Payment Method',
      `Amount (${currency})`,
      'Note',
    ].join(',')
  );

  const sorted = expenses.slice().sort((a, b) => a.date.localeCompare(b.date));
  for (const e of sorted) {
    lines.push(
      [
        e.date,
        escapeCsvCell(e.title),
        escapeCsvCell(getCategoryLabel(e.category, language)),
        escapeCsvCell(getPaymentMethodLabel(e.paymentMethod, language)),
        String(e.amount),
        escapeCsvCell(e.note ?? ''),
      ].join(',')
    );
  }

  // UTF-8 BOM ensures Urdu script displays cleanly in Microsoft Excel and Google Sheets
  const csvContent = `\uFEFF${lines.join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `gharelu-saheli-report-${monthKey}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
