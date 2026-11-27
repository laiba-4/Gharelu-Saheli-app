import { LanguageCode } from '../types/budget';

export interface UiStrings {
  brandName: string;
  navLedger: string;
  navMonthEnd: string;
  navBudgets: string;
  navBills: string;
  navVoice: string;
  navMarket: string;
  addExpense: string;
  signInGoogle: string;
  signOut: string;
  cloudSynced: string;
  guestMode: string;
  dueSuffix: string;
  ofWord: string;
  usedSuffix: string;
  leftSuffix: string;
  overBudgetBy: string;
  currentMonth: string;

  // Daily Ledger
  ledgerHeading: string;
  ledgerSubtitle: string;
  monthlyBudget: string;
  adjust: string;
  allowanceSuffix: string;
  totalSpent: string;
  entriesWord: string;
  daysWord: string;
  remainingBalance: string;
  onTrackMonthEnd: string;
  approachingLimit: string;
  dailyAverage: string;
  savingsLogged: string;
  quickEntryTitle: string;
  quickEntryHint: string;
  dateLabel: string;
  itemLabel: string;
  itemPlaceholder: string;
  categoryLabel: string;
  modeLabel: string;
  amountLabel: string;
  saveBtn: string;
  frequentLabel: string;
  searchPlaceholder: string;
  allCategories: string;
  allModes: string;
  resetBtn: string;
  subtotalLabel: string;
  noMatchingTitle: string;
  noMatchingSub: string;
  clearFilters: string;
  noEntriesFor: string;
  noEntriesSub: string;
  logFirstExpense: string;
  keepBtn: string;
  deleteBtn: string;

  // Month-End Review
  closingStatementKicker: string;
  monthEndHeadingSuffix: string;
  monthEndSubtitle: string;
  downloadCsv: string;
  printReport: string;
  totalMonthSpend: string;
  closingBalanceSavings: string;
  plusLoggedInSavings: string;
  comparedTo: string;
  noPriorMonth: string;
  lowerThanLastMonth: string;
  higherThanLastMonth: string;
  topCategoryPeak: string;
  peakLabel: string;
  noEntriesShort: string;
  categorySummaryTitle: string;
  categorySummarySub: string;
  activeCategories: string;
  colCategory: string;
  colBudgeted: string;
  colActualSpent: string;
  colShare: string;
  colStatusVariance: string;
  noSpend: string;
  savedWord: string;
  overByWord: string;
  totalMonthlySummary: string;
  underBudgetBy: string;
  dailyCadenceTitle: string;
  dailyCadenceSub: string;
  targetPerDay: string;
  reconciliationTitle: string;
  reconciliationSub: string;
  transactionsWord: string;
  sixMonthTrendTitle: string;
  top5Title: string;
  top5Sub: string;
  notesTitle: string;
  notesSub: string;
  notesPlaceholder: string;

  // Budgets & Savings
  budgetsHeading: string;
  budgetsSubtitle: string;
  monthlyAllowance: string;
  editAllowance: string;
  cancelBtn: string;
  sumOfCategoryLimits: string;
  matchAllowance: string;
  totalCommitteeSavings: string;
  acrossJars: string;
  categoryLimitsTitle: string;
  categoryLimitsSub: string;
  monthlyLimitCol: string;
  spentInCol: string;
  statusCol: string;
  exceededWord: string;
  nearLimitWord: string;
  onTrackWord: string;
  gullakTitle: string;
  gullakSub: string;
  newSavingsJar: string;
  goalNameLabel: string;
  goalTargetLabel: string;
  savedSoFarLabel: string;
  noteOptionalLabel: string;
  addBtn: string;
  customPlaceholder: string;

  // Fixed Bills
  billsHeading: string;
  billsSubtitle: string;
  totalFixedCommitments: string;
  recurringItemsWord: string;
  paidInWord: string;
  settledWord: string;
  remainingPending: string;
  allBillsSettled: string;
  pendingPayment: string;
  checklistWord: string;
  autoLogCheckbox: string;
  dueDayWord: string;
  paidOnWord: string;
  markPaid: string;
  markUnpaid: string;
  addRecurringTitle: string;
  billNameLabel: string;
  dueDayLabel: string;

  // Voice Saheli (Live API)
  voiceHeading: string;
  voiceSubtitle: string;
  voiceStartBtn: string;
  voiceStopBtn: string;
  voiceConnecting: string;
  voiceListening: string;
  voiceIdle: string;
  voiceTrySaying: string;
  voiceLoggedToast: string;
  voiceTranscriptTitle: string;
  voiceEmptyTranscript: string;
  voiceSendPromptPlaceholder: string;
  voiceSendBtn: string;

  // Bazaar Rates (Google Search Grounding)
  marketHeading: string;
  marketSubtitle: string;
  marketCityLabel: string;
  marketSearchPlaceholder: string;
  marketSearchBtn: string;
  marketSearching: string;
  marketQuickQueries: string;
  marketAnswerTitle: string;
  marketSourcesTitle: string;
  marketEmptyState: string;

  // Modals
  editExpenseTitle: string;
  recordExpenseTitle: string;
  quickFillLabel: string;
  whatExpenseLabel: string;
  saveChangesBtn: string;
  saveExpenseBtn: string;
  settingsTitle: string;
  yourNameLabel: string;
  ledgerNameLabel: string;
  currencyLabel: string;
  languageLabel: string;
  savePreferencesBtn: string;
  backupTitle: string;
  backupDesc: string;
  exportJson: string;
  importBackup: string;
  loadSample: string;
  startFresh: string;
  confirmClearText: string;
  clearAllBtn: string;
}

export const STRINGS: Record<LanguageCode, UiStrings> = {
  ur: {
    brandName: 'گھریلو سہیلی',
    navLedger: 'روزانہ کھاتہ',
    navMonthEnd: 'ماہانہ خلاصہ',
    navBudgets: 'بجٹ اور بچت',
    navBills: 'ماہانہ بل و تنخواہیں',
    navVoice: 'آواز سہیلی',
    navMarket: 'بازار ریٹ اور بچت',
    addExpense: 'نیا خرچ لکھیں',
    signInGoogle: 'گوگل سے سائن ان کریں',
    signOut: 'سائن آؤٹ',
    cloudSynced: 'کلاؤڈ میں محفوظ',
    guestMode: 'مقامی کھاتہ',
    dueSuffix: 'باقی',
    ofWord: 'از',
    usedSuffix: 'خرچ',
    leftSuffix: 'باقی',
    overBudgetBy: 'بجٹ سے زائد:',
    currentMonth: 'موجودہ مہینہ',

    ledgerHeading: 'روزانہ کے گھریلو اخراجات',
    ledgerSubtitle:
      'ہر روز کا خرچ کیٹیگری کے ساتھ درج کریں اور مہینے کے آخر میں مکمل حساب دیکھیں۔',
    monthlyBudget: 'ماہانہ گھریلو بجٹ',
    adjust: 'تبدیل کریں',
    allowanceSuffix: 'کا مقررہ بجٹ',
    totalSpent: 'کل خرچ',
    entriesWord: 'اندراجات',
    daysWord: 'دن',
    remainingBalance: 'باقی رقم',
    onTrackMonthEnd: 'بجٹ کے اندر ہے',
    approachingLimit: 'ماہانہ حد کے قریب',
    dailyAverage: 'روزانہ اوسط خرچ',
    savingsLogged: 'بچت / کمیٹی میں جمع:',
    quickEntryTitle: 'فوری روزانہ اندراج',
    quickEntryHint:
      'کیٹیگری منتخب کریں تاکہ مہینے کے آخر میں خودکار خلاصہ تیار ہو جائے',
    dateLabel: 'تاریخ',
    itemLabel: 'خرچ کی تفصیل',
    itemPlaceholder: 'مثلاً تازہ سبزی اور دودھ، آٹا، بجلی کا بل',
    categoryLabel: 'کیٹیگری',
    modeLabel: 'ادائیگی کا طریقہ',
    amountLabel: 'رقم',
    saveBtn: 'محفوظ کریں',
    frequentLabel: 'روزمرہ اشیاء:',
    searchPlaceholder: 'آئٹم، کیٹیگری یا نوٹ تلاش کریں...',
    allCategories: 'تمام کیٹیگریز',
    allModes: 'سب',
    resetBtn: 'صاف کریں',
    subtotalLabel: 'مجموعی رقم:',
    noMatchingTitle: 'کوئی مماثل اندراج نہیں ملا',
    noMatchingSub: 'فلٹر صاف کریں یا تمام کیٹیگریز منتخب کریں۔',
    clearFilters: 'فلٹر ختم کریں',
    noEntriesFor: 'اس مہینے میں ابھی کوئی خرچ درج نہیں:',
    noEntriesSub:
      'اوپر فوری اندراج فارم استعمال کریں یا پہلا خرچ لکھ کر کھاتہ شروع کریں۔',
    logFirstExpense: 'پہلا خرچ درج کریں',
    keepBtn: 'رہنے دیں',
    deleteBtn: 'حذف کریں',

    closingStatementKicker: 'ماہانہ اختتامی رپورٹ',
    monthEndHeadingSuffix: 'ماہانہ خلاصہ',
    monthEndSubtitle:
      'کیٹیگری کے لحاظ سے کل خرچ، نقد و ایزی پیسہ کی مطابقت، اور CSV رپورٹ ڈاؤن لوڈ کریں۔',
    downloadCsv: 'CSV ڈاؤن لوڈ کریں',
    printReport: 'پرنٹ رپورٹ',
    totalMonthSpend: 'اس مہینے کا کل خرچ',
    closingBalanceSavings: 'ماہانہ بچت / باقی رقم',
    plusLoggedInSavings: 'اضافی بچت اور کمیٹی:',
    comparedTo: 'گزشتہ مہینے سے موازنہ',
    noPriorMonth: 'پچھلے مہینے کا ڈیٹا موجود نہیں',
    lowerThanLastMonth: 'پچھلے مہینے سے کم خرچ',
    higherThanLastMonth: 'پچھلے مہینے سے زیادہ خرچ',
    topCategoryPeak: 'سب سے زیادہ خرچ',
    peakLabel: 'سب سے مہنگا دن:',
    noEntriesShort: 'کوئی اندراج نہیں',
    categorySummaryTitle: 'کیٹیگری کے لحاظ سے ماہانہ خلاصہ',
    categorySummarySub:
      'کھانا، کرایہ، بل، خریداری اور بچت کا مقررہ بجٹ سے موازنہ۔ تفصیل دیکھنے کے لیے کسی بھی کیٹیگری پر کلک کریں۔',
    activeCategories: 'فعال کیٹیگریز',
    colCategory: 'کیٹیگری',
    colBudgeted: 'مقررہ بجٹ',
    colActualSpent: 'اصل خرچ',
    colShare: 'حصہ %',
    colStatusVariance: 'بچت / فرق',
    noSpend: 'کوئی خرچ نہیں',
    savedWord: 'بچت',
    overByWord: 'زائد',
    totalMonthlySummary: 'ماہانہ مجموعی حساب',
    underBudgetBy: 'بجٹ سے بچت:',
    dailyCadenceTitle: 'روزانہ خرچ کا گراف',
    dailyCadenceSub: 'پورے مہینے کے ہر دن کے اخراجات کا جائزہ',
    targetPerDay: 'روزانہ ہدف:',
    reconciliationTitle: 'نقد اور اکاؤنٹ کا حساب',
    reconciliationSub: 'پرس کی نقد رقم، ایزی پیسہ اور بینک کارڈ کا موازنہ',
    transactionsWord: 'لین دین',
    sixMonthTrendTitle: '6 ماہ کا موازنہ',
    top5Title: 'مہینے کے 5 سب سے بڑے اخراجات',
    top5Sub: 'اس مہینے کی پانچ بڑی ادائیگیاں',
    notesTitle: 'ماہانہ یادداشت اور اگلے مہینے کا منصوبہ',
    notesSub:
      'اپنے مشاہدات اور اگلے مہینے کی بچت کا منصوبہ لکھیں۔ یہ خودکار طور پر محفوظ ہو جاتا ہے۔',
    notesPlaceholder:
      'مثلاً اس ماہ بجلی کا بل کم آیا، بچی ہوئی رقم کمیٹی یا ایمرجنسی فنڈ میں رکھنی ہے۔..',

    budgetsHeading: 'کیٹیگری بجٹ اور بچت (گلک / کمیٹی)',
    budgetsSubtitle:
      'ہر گھریلو شعبے کی ماہانہ حد طے کریں اور اپنی بچت کے اہداف کی نگرانی کریں۔',
    monthlyAllowance: 'مجموعی ماہانہ گھریلو بجٹ',
    editAllowance: 'بجٹ تبدیل کریں',
    cancelBtn: 'منسوخ',
    sumOfCategoryLimits: 'کیٹیگری حدود کا مجموعہ:',
    matchAllowance: 'مجموعے کے برابر کریں',
    totalCommitteeSavings: 'کل بچت / کمیٹی فنڈ',
    acrossJars: 'بچت اہداف میں',
    categoryLimitsTitle: 'کیٹیگری وار ماہانہ حدود',
    categoryLimitsSub: 'کسی بھی کیٹیگری کی رقم براہِ راست تبدیل کریں۔',
    monthlyLimitCol: 'ماہانہ حد',
    spentInCol: 'اس ماہ کا خرچ',
    statusCol: 'صورتحال',
    exceededWord: 'حد سے زیادہ',
    nearLimitWord: 'حد کے قریب',
    onTrackWord: 'مناسب',
    gullakTitle: 'ذاتی گلک اور کمیٹی اہداف',
    gullakSub:
      'ایمرجنسی فنڈ، سونے کی بچت، یا گھریلو ضروریات کے لیے الگ بچت ریکارڈ رکھیں۔',
    newSavingsJar: 'نیا بچت ہدف',
    goalNameLabel: 'ہدف کا نام',
    goalTargetLabel: 'مطلوبہ رقم',
    savedSoFarLabel: 'اب تک جمع',
    noteOptionalLabel: 'نوٹ (اختیاری)',
    addBtn: 'شامل کریں',
    customPlaceholder: 'رقم',

    billsHeading: 'ماہانہ مقررہ بل اور گھریلو تنخواہیں',
    billsSubtitle:
      'کرایہ، ماسی کی تنخواہ، واپڈا بجلی، سوئی گیس، انٹرنیٹ اور کمیٹی کی ادائیگی یاد رکھیں۔',
    totalFixedCommitments: 'کل مقررہ ماہانہ بل',
    recurringItemsWord: 'ماہانہ ادائیگیاں',
    paidInWord: 'ادا شدہ',
    settledWord: 'مکمل',
    remainingPending: 'باقی واجب الادا',
    allBillsSettled: 'اس مہینے کے تمام بل ادا ہو چکے ہیں',
    pendingPayment: 'ادائیگی باقی ہے',
    checklistWord: 'بل فہرست',
    autoLogCheckbox: 'ادا شدہ نشان لگانے پر روزانہ کھاتے میں خودکار درج کریں',
    dueDayWord: 'آخری تاریخ',
    paidOnWord: 'ادائیگی کی تاریخ:',
    markPaid: 'ادا ہو گیا',
    markUnpaid: 'واپس باقی کریں',
    addRecurringTitle: 'نیا ماہانہ بل یا تنخواہ شامل کریں',
    billNameLabel: 'بل یا ملازمہ کا نام',
    dueDayLabel: 'تاریخ (دن)',

    voiceHeading: 'آواز سہیلی — بول کر بجٹ سنبھالیں',
    voiceSubtitle:
      'اردو یا انگریزی میں براہِ راست بات کریں، اپنے خرچ کی تفصیل پوچھیں، یا بول کر نیا خرچ کھاتے میں درج کروائیں۔',
    voiceStartBtn: 'آواز گفتگو شروع کریں',
    voiceStopBtn: 'گفتگو بند کریں',
    voiceConnecting: 'رابطہ جڑ رہا ہے...',
    voiceListening: 'سہیلی سن رہی ہے — اردو یا انگریزی میں بولیں',
    voiceIdle: 'شروع کرنے کے لیے بٹن دبائیں اور مائیک کی اجازت دیں',
    voiceTrySaying: 'آزما کر دیکھیں:',
    voiceLoggedToast: 'آواز کے ذریعے نیا خرچ درج ہو گیا:',
    voiceTranscriptTitle: 'لائیو گفتگو کا ریکارڈ',
    voiceEmptyTranscript:
      'گفتگو شروع ہونے کے بعد آپ کی اور گھریلو سہیلی کی بات چیت یہاں نظر آئے گی۔',
    voiceSendPromptPlaceholder: 'یا یہاں مختصر پیغام لکھ کر بھیجیں...',
    voiceSendBtn: 'بھیجیں',

    marketHeading: 'تازہ پاکستانی بازار ریٹ اور بچت رہنمائی',
    marketSubtitle:
      'گوگل سرچ سے آج کے آٹا، چینی، گھی، سبزی منڈی، سونے اور بجلی/گیس کے تازہ ریٹ PKR میں معلوم کریں۔',
    marketCityLabel: 'شہر',
    marketSearchPlaceholder:
      'مثلاً آج لاہور میں آٹا، چینی اور چکن کا ریٹ کیا ہے؟',
    marketSearchBtn: 'تازہ ریٹ معلوم کریں',
    marketSearching: 'تازہ ترین ریٹ تلاش کیے جا رہے ہیں...',
    marketQuickQueries: 'فوری سوالات:',
    marketAnswerTitle: 'تازہ بازار رپورٹ',
    marketSourcesTitle: 'مصدقہ ویب ذرائع',
    marketEmptyState:
      'اوپر کوئی فوری سوال منتخب کریں یا اپنا سوال لکھیں تاکہ آج کے تازہ پاکستانی بازار ریٹ مل سکیں۔',

    editExpenseTitle: 'خرچ میں ترمیم کریں',
    recordExpenseTitle: 'نیا گھریلو خرچ درج کریں',
    quickFillLabel: 'عام گھریلو اخراجات فوری بھریں',
    whatExpenseLabel: 'کس چیز پر خرچ ہوا؟',
    saveChangesBtn: 'تبدیلیاں محفوظ کریں',
    saveExpenseBtn: 'خرچ محفوظ کریں',
    settingsTitle: 'گھریلو پروفائل، زبان اور بیک اپ',
    yourNameLabel: 'آپ کا نام',
    ledgerNameLabel: 'کھاتے کا نام',
    currencyLabel: 'کرنسی',
    languageLabel: 'زبان (Language)',
    savePreferencesBtn: 'ترجیحات محفوظ کریں',
    backupTitle: 'ڈیٹا بیک اپ اور نیا آغاز',
    backupDesc:
      'گوگل سائن ان سے آپ کا ڈیٹا کلاؤڈ میں محفوظ رہتا ہے۔ آپ JSON بیک اپ بھی محفوظ کر سکتی ہیں۔',
    exportJson: 'JSON بیک اپ محفوظ کریں',
    importBackup: 'بیک اپ بحال کریں',
    loadSample: 'نمونہ ڈیٹا لوڈ کریں',
    startFresh: 'نیا آغاز (تمام اخراجات صاف کریں)',
    confirmClearText: 'کیا آپ واقعی تمام درج شدہ اخراجات حذف کرنا چاہتی ہیں؟',
    clearAllBtn: 'سب صاف کریں',
  },
  en: {
    brandName: 'Gharelu Saheli',
    navLedger: 'Daily Ledger',
    navMonthEnd: 'Month-End Review',
    navBudgets: 'Budgets & Savings',
    navBills: 'Fixed Monthly Bills',
    navVoice: 'Voice Saheli',
    navMarket: 'Bazaar Rates',
    addExpense: 'Add Expense',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    cloudSynced: 'Cloud Synced',
    guestMode: 'Local Ledger',
    dueSuffix: 'due',
    ofWord: 'of',
    usedSuffix: 'used',
    leftSuffix: 'left',
    overBudgetBy: 'Over budget by',
    currentMonth: 'Current Month',

    ledgerHeading: 'Daily Expense Ledger',
    ledgerSubtitle:
      'Record everyday household spending in PKR by category and review your full balance at month-end.',
    monthlyBudget: 'Monthly Budget',
    adjust: 'Adjust',
    allowanceSuffix: 'allowance',
    totalSpent: 'Total Spent',
    entriesWord: 'entries',
    daysWord: 'days',
    remainingBalance: 'Remaining Balance',
    onTrackMonthEnd: 'On track for month-end',
    approachingLimit: 'Approaching monthly limit',
    dailyAverage: 'Daily Average',
    savingsLogged: 'Savings / Committee logged:',
    quickEntryTitle: 'Quick Daily Entry',
    quickEntryHint:
      'Select a category to organize your month-end summary automatically',
    dateLabel: 'Date',
    itemLabel: 'Expense Item',
    itemPlaceholder: 'e.g., Fresh sabzi & milk, Chakki atta, WAPDA bill',
    categoryLabel: 'Category',
    modeLabel: 'Payment Mode',
    amountLabel: 'Amount',
    saveBtn: 'Save',
    frequentLabel: 'Frequent:',
    searchPlaceholder: 'Search item, category, or note...',
    allCategories: 'All Categories',
    allModes: 'All',
    resetBtn: 'Reset',
    subtotalLabel: 'Subtotal:',
    noMatchingTitle: 'No matching expenses found',
    noMatchingSub:
      'Try clearing your search or switching back to All Categories.',
    clearFilters: 'Clear Filters',
    noEntriesFor: 'No expenses logged for',
    noEntriesSub:
      'Use the Quick Daily Entry bar above or click Log First Expense to begin.',
    logFirstExpense: 'Log First Expense',
    keepBtn: 'Keep',
    deleteBtn: 'Delete',

    closingStatementKicker: 'Month-End Closing Statement',
    monthEndHeadingSuffix: 'Month-End Review',
    monthEndSubtitle:
      'Category-by-category spending summary, purse & Easypaisa reconciliation, and CSV report export.',
    downloadCsv: 'Download CSV',
    printReport: 'Print Report',
    totalMonthSpend: 'Total Month Spend',
    closingBalanceSavings: 'Closing Balance & Savings',
    plusLoggedInSavings: 'Plus logged in Savings:',
    comparedTo: 'Compared to',
    noPriorMonth: 'No prior month entries yet',
    lowerThanLastMonth: 'lower than last month',
    higherThanLastMonth: 'higher than last month',
    topCategoryPeak: 'Top Category & Peak Day',
    peakLabel: 'Peak:',
    noEntriesShort: 'No entries',
    categorySummaryTitle: 'Spending Summary by Category',
    categorySummarySub:
      'Compare Food, Rent, Utilities, Shopping, Savings, and household categories against limits. Click any row to inspect daily entries.',
    activeCategories: 'active categories',
    colCategory: 'Category',
    colBudgeted: 'Budgeted',
    colActualSpent: 'Actual Spent',
    colShare: 'Share',
    colStatusVariance: 'Status / Variance',
    noSpend: 'No spend',
    savedWord: 'Saved',
    overByWord: 'Over by',
    totalMonthlySummary: 'Total Monthly Summary',
    underBudgetBy: 'Under budget by',
    dailyCadenceTitle: 'Daily Spending Cadence',
    dailyCadenceSub: 'Day-by-day outflow across the month',
    targetPerDay: 'Target:',
    reconciliationTitle: 'Purse & Account Reconciliation',
    reconciliationSub: 'Verify Cash vs. Easypaisa/JazzCash vs. Bank Card totals',
    transactionsWord: 'transactions',
    sixMonthTrendTitle: '6-Month Spending Trend',
    top5Title: 'Top 5 Largest Expenses',
    top5Sub: 'Highest individual outflows this month',
    notesTitle: 'Month-End Notes & Next Month Plan',
    notesSub:
      'Jot down observations or adjustments for next month. Saved automatically.',
    notesPlaceholder:
      'Write your closing note for this month (e.g., electricity was lower, move surplus to Committee / Emergency fund)...',

    budgetsHeading: 'Category Budgets & Savings',
    budgetsSubtitle:
      'Set monthly limits per household category and track your Gullak & Committee savings goals.',
    monthlyAllowance: 'Monthly Household Allowance',
    editAllowance: 'Edit Allowance',
    cancelBtn: 'Cancel',
    sumOfCategoryLimits: 'Sum of category limits:',
    matchAllowance: 'Match allowance to category total',
    totalCommitteeSavings: 'Total Gullak / Committee Savings',
    acrossJars: 'savings goals',
    categoryLimitsTitle: 'Category Monthly Limits',
    categoryLimitsSub: 'Adjust any category monthly target directly.',
    monthlyLimitCol: 'Monthly Limit',
    spentInCol: 'Spent',
    statusCol: 'Status',
    exceededWord: 'Exceeded',
    nearLimitWord: 'Near limit',
    onTrackWord: 'On track',
    gullakTitle: 'Personal Gullak & Committee Jars',
    gullakSub:
      'Track emergency cash, gold savings, or home upgrade milestones separately.',
    newSavingsJar: 'New Savings Goal',
    goalNameLabel: 'Goal Name',
    goalTargetLabel: 'Target',
    savedSoFarLabel: 'Saved So Far',
    noteOptionalLabel: 'Note (Optional)',
    addBtn: 'Add',
    customPlaceholder: 'Amount',

    billsHeading: 'Fixed Monthly Bills & Staff Hisaab',
    billsSubtitle:
      'Track rent, Maasi salary, WAPDA electricity, Sui Gas, internet, and monthly Committee.',
    totalFixedCommitments: 'Total Fixed Commitments',
    recurringItemsWord: 'recurring monthly items',
    paidInWord: 'Paid',
    settledWord: 'settled',
    remainingPending: 'Remaining Pending',
    allBillsSettled: 'All bills settled for this month',
    pendingPayment: 'pending payment',
    checklistWord: 'Checklist',
    autoLogCheckbox: 'Automatically record in Daily Ledger when marked paid',
    dueDayWord: 'Due day',
    paidOnWord: 'Paid on',
    markPaid: 'Mark Paid',
    markUnpaid: 'Mark Unpaid',
    addRecurringTitle: 'Add Recurring Monthly Bill',
    billNameLabel: 'Bill or Staff Name',
    dueDayLabel: 'Due Day',

    voiceHeading: 'Voice Saheli — Live Voice Companion',
    voiceSubtitle:
      'Speak naturally in Urdu or English to review your monthly budget or log new daily expenses hands-free.',
    voiceStartBtn: 'Start Voice Conversation',
    voiceStopBtn: 'End Conversation',
    voiceConnecting: 'Connecting voice session...',
    voiceListening: 'Listening — speak in Urdu or English',
    voiceIdle: 'Click start and allow microphone access to talk with Saheli',
    voiceTrySaying: 'Try saying:',
    voiceLoggedToast: 'Logged via voice:',
    voiceTranscriptTitle: 'Live Conversation Transcript',
    voiceEmptyTranscript:
      'Once connected, your spoken conversation with Gharelu Saheli will appear here in real time.',
    voiceSendPromptPlaceholder: 'Or type a quick message into the live session...',
    voiceSendBtn: 'Send',

    marketHeading: 'Live Pakistani Bazaar Rates & Saving Tips',
    marketSubtitle:
      'Search up-to-date PKR prices for atta, sugar, ghee, vegetables, gold, and utility tariffs across Pakistan via Google Search.',
    marketCityLabel: 'City',
    marketSearchPlaceholder:
      'e.g., Today atta, sugar, and chicken rates in Lahore or Karachi',
    marketSearchBtn: 'Check Live Rates',
    marketSearching: 'Searching latest Pakistani rates...',
    marketQuickQueries: 'Quick checks:',
    marketAnswerTitle: 'Live Market Summary',
    marketSourcesTitle: 'Verified Web Sources',
    marketEmptyState:
      'Select a quick check above or ask about any grocery, gold, or utility rate in Pakistan.',

    editExpenseTitle: 'Edit Expense Entry',
    recordExpenseTitle: 'Record Daily Expense',
    quickFillLabel: 'Quick fill frequent items',
    whatExpenseLabel: 'What was this expense for?',
    saveChangesBtn: 'Save Changes',
    saveExpenseBtn: 'Save Expense',
    settingsTitle: 'Household Profile, Language & Backup',
    yourNameLabel: 'Your Name',
    ledgerNameLabel: 'Ledger Name',
    currencyLabel: 'Currency',
    languageLabel: 'Language',
    savePreferencesBtn: 'Save Preferences',
    backupTitle: 'Data Backup & Ledger Reset',
    backupDesc:
      'Sign in with Google for automatic cloud sync across devices, or export a JSON backup anytime.',
    exportJson: 'Export JSON Backup',
    importBackup: 'Import Backup',
    loadSample: 'Load Sample Data',
    startFresh: 'Start fresh (clear all expense entries)',
    confirmClearText: 'Remove all logged expenses to begin fresh?',
    clearAllBtn: 'Clear All',
  },
};
