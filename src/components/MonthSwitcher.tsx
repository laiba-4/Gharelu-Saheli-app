import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LanguageCode } from '../types/budget';
import { t } from '../data/i18n';
import {
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonth,
} from '../utils/formatters';

interface MonthSwitcherProps {
  selectedMonth: string;
  language: LanguageCode;
  onChangeMonth: (monthKey: string) => void;
}

export function MonthSwitcher({
  selectedMonth,
  language,
  onChangeMonth,
}: MonthSwitcherProps) {
  const currentMonth = getCurrentMonthKey();
  const isCurrent = selectedMonth === currentMonth;

  return (
    <div className="inline-flex items-center gap-1.5 no-print">
      <div
        dir="ltr"
        className="inline-flex items-center bg-white border border-neutral-200 rounded-lg p-0.5"
      >
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
          aria-label={t(language, 'prevMonth')}
          className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="px-3 text-sm font-semibold text-neutral-900 tabular-nums whitespace-nowrap min-w-[138px] text-center">
          {formatMonthLabel(selectedMonth, language)}
        </span>
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
          aria-label={t(language, 'nextMonth')}
          className="p-2 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {!isCurrent && (
        <button
          type="button"
          onClick={() => onChangeMonth(currentMonth)}
          className="px-3 py-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 bg-white border border-neutral-200 hover:bg-neutral-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {t(language, 'currentMonth')}
        </button>
      )}
    </div>
  );
}
