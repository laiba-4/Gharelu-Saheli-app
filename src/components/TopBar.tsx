import { Menu, Plus } from 'lucide-react';
import { ActiveView, LanguageCode } from '../types/budget';
import { t } from '../data/i18n';

interface TopBarProps {
  householdName: string;
  activeView: ActiveView;
  language: LanguageCode;
  onOpenMobileMenu: () => void;
  onOpenAddExpense: () => void;
}

const VIEW_LABEL_KEYS: Record<ActiveView, string> = {
  ledger: 'navLedger',
  'month-end': 'navMonthEnd',
  budgets: 'navBudgets',
  bills: 'navBills',
  voice: 'navVoice',
  market: 'navMarket',
};

export function TopBar({
  householdName,
  activeView,
  language,
  onOpenMobileMenu,
  onOpenAddExpense,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-neutral-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 text-neutral-600 hover:text-neutral-900 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-sm min-w-0"
        >
          <span className="hidden sm:inline text-neutral-500 truncate max-w-[180px]">
            {householdName}
          </span>
          <span className="hidden sm:inline text-neutral-300" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-neutral-900 truncate">
            {t(language, VIEW_LABEL_KEYS[activeView])}
          </span>
        </nav>
      </div>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenAddExpense}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#6D2849] hover:bg-[#581F3B] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t(language, 'addExpense')}</span>
        </button>
      </div>
    </header>
  );
}
