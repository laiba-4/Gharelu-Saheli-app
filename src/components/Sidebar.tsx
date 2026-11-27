import { useState } from 'react';
import {
  BookOpen,
  BarChart3,
  Wallet,
  CalendarCheck,
  Mic,
  TrendingUp,
  Settings,
  X,
  LogIn,
  LogOut,
} from 'lucide-react';
import { ActiveView, CurrencyCode, LanguageCode } from '../types/budget';
import { formatMoney, formatMonthLabel } from '../utils/formatters';
import { t } from '../data/i18n';

const AVATAR_URL = '/src/assets/images/avatar_household_profile_1795785226247.jpg';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  selectedMonth: string;
  monthSpent: number;
  monthlyBudget: number;
  currency: CurrencyCode;
  language: LanguageCode;
  onToggleLanguage: (lang: LanguageCode) => void;
  ownerName: string;
  householdName: string;
  pendingBillsCount: number;
  isSignedIn: boolean;
  userPhotoUrl?: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  onSelectView,
  selectedMonth,
  monthSpent,
  monthlyBudget,
  currency,
  language,
  onToggleLanguage,
  ownerName,
  householdName,
  pendingBillsCount,
  isSignedIn,
  userPhotoUrl,
  onSignIn,
  onSignOut,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const navItems: { id: ActiveView; labelKey: string; icon: typeof BookOpen }[] = [
    { id: 'ledger', labelKey: 'navLedger', icon: BookOpen },
    { id: 'month-end', labelKey: 'navMonthEnd', icon: BarChart3 },
    { id: 'budgets', labelKey: 'navBudgets', icon: Wallet },
    { id: 'bills', labelKey: 'navBills', icon: CalendarCheck },
    { id: 'voice', labelKey: 'navVoice', icon: Mic },
    { id: 'market', labelKey: 'navMarket', icon: TrendingUp },
  ];

  const percentUsed =
    monthlyBudget > 0
      ? Math.min(100, Math.round((monthSpent / monthlyBudget) * 100))
      : 0;
  const isOver = monthlyBudget > 0 && monthSpent > monthlyBudget;
  const isNear = !isOver && percentUsed >= 80;

  const initials = ownerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const avatarSrc = userPhotoUrl || AVATAR_URL;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-e border-neutral-200">
      {/* Brand Wordmark */}
      <div className="flex items-center justify-between h-16 px-6 border-b border-neutral-200 shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectView('ledger');
            onCloseMobile();
          }}
          className="font-serif text-lg font-semibold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] rounded"
        >
          {t(language, 'brandName')}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 text-neutral-500 hover:text-neutral-900 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 px-3 py-5 space-y-1 overflow-y-auto"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849] ${
                isActive
                  ? 'bg-[#6D2849]/10 text-[#6D2849] font-semibold'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 font-medium'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{t(language, item.labelKey)}</span>
              </span>
              {item.id === 'bills' && pendingBillsCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-neutral-500">
                  {pendingBillsCount} {t(language, 'dueLabel')}
                </span>
              )}
            </button>
          );
        })}

        {/* Quiet Active Month Pace Summary */}
        <div className="pt-5 mt-5 border-t border-neutral-200 px-3">
          <p className="text-xs font-medium text-neutral-500">
            {formatMonthLabel(selectedMonth, language)}
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-mono text-base font-semibold tabular-nums ltr-num text-neutral-900">
              {formatMoney(monthSpent, currency)}
            </span>
            <span className="font-mono text-xs tabular-nums ltr-num text-neutral-500">
              / {formatMoney(monthlyBudget, currency)}
            </span>
          </div>
          <div
            className="mt-2.5 h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={percentUsed}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Monthly budget used"
          >
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isOver ? 'bg-[#B91C1C]' : isNear ? 'bg-[#B45309]' : 'bg-[#6D2849]'
              }`}
              style={{ width: `${percentUsed}%` }}
            />
          </div>
          <p
            className={`mt-2 text-xs font-medium ${
              isOver
                ? 'text-[#B91C1C]'
                : isNear
                  ? 'text-[#B45309]'
                  : 'text-neutral-600'
            }`}
          >
            {isOver
              ? `${t(language, 'overBudgetBy')} ${formatMoney(monthSpent - monthlyBudget, currency)}`
              : `${percentUsed}% ${t(language, 'usedLabel')} · ${formatMoney(Math.max(0, monthlyBudget - monthSpent), currency)} ${t(language, 'leftLabel')}`}
          </p>
        </div>

        {/* Language Segmented Control */}
        <div className="pt-4 mt-4 border-t border-neutral-200 px-3">
          <div
            role="group"
            aria-label="Language switch"
            className="grid grid-cols-2 gap-1 p-1 bg-neutral-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onToggleLanguage('ur')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                language === 'ur'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              اردو
            </button>
            <button
              type="button"
              onClick={() => onToggleLanguage('en')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                language === 'en'
                  ? 'bg-white text-neutral-900 shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              English
            </button>
          </div>
        </div>
      </nav>

      {/* Account & Cloud Auth Footer */}
      <div className="p-3 border-t border-neutral-200 space-y-2 shrink-0">
        {!isSignedIn ? (
          <button
            type="button"
            onClick={onSignIn}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#6D2849] bg-[#6D2849]/8 hover:bg-[#6D2849]/15 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t(language, 'signInGoogle')}</span>
          </button>
        ) : (
          <div className="flex items-center justify-between px-2 py-1 text-xs text-neutral-500">
            <span>{t(language, 'cloudSyncActive')}</span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900 font-medium"
            >
              <LogOut className="w-3 h-3" aria-hidden="true" />
              <span>{t(language, 'signOut')}</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-neutral-100 transition-colors duration-150 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6D2849]"
        >
          {avatarFailed ? (
            <div className="w-9 h-9 rounded-full bg-[#6D2849]/12 text-[#6D2849] flex items-center justify-center text-xs font-semibold shrink-0">
              {initials || 'GS'}
            </div>
          ) : (
            <img
              src={avatarSrc}
              alt={ownerName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-neutral-200 shrink-0"
            />
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-neutral-900 truncate">
              {ownerName}
            </p>
            <p className="text-xs text-neutral-500 truncate">{householdName}</p>
          </div>
          <Settings className="w-4 h-4 text-neutral-400 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 no-print">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-neutral-950/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 start-0 w-72 max-w-[85vw] shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
