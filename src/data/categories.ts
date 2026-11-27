import {
  CategoryId,
  CategoryMeta,
  CurrencyCode,
  LanguageCode,
  PaymentMethod,
  QuickPreset,
} from '../types/budget';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'food',
    label: 'Food',
    labelUr: 'کھانا اور راشن (Food)',
    description: 'Daily groceries, fresh sabzi, fruits, milk, atta, oil & kitchen ration',
    descriptionUr: 'روزانہ سبزی، پھل، دودھ، آٹا، دال، گھی اور کچن راشن',
    chartColor: '#6D2849',
    defaultBudget: 24000,
  },
  {
    id: 'rent',
    label: 'Rent',
    labelUr: 'کرایہ (Rent)',
    description: 'Monthly house rent, society maintenance & housing charges',
    descriptionUr: 'مکان کا ماہانہ کرایہ اور سوسائٹی مینٹیننس',
    chartColor: '#3B4D6B',
    defaultBudget: 30000,
  },
  {
    id: 'utilities',
    label: 'Utilities',
    labelUr: 'بل اور سہولیات (Utilities)',
    description: 'WAPDA electricity, Sui Gas, water, Wi-Fi & mobile packages',
    descriptionUr: 'بجلی (واپڈا)، سوئی گیس، پانی، انٹرنیٹ اور موبائل پیکیج',
    chartColor: '#2E6B5E',
    defaultBudget: 12000,
  },
  {
    id: 'shopping',
    label: 'Shopping',
    labelUr: 'خریداری (Shopping)',
    description: 'Clothing, lawn suits, kitchenware, tailoring & personal care',
    descriptionUr: 'کپڑے، سلائی، کچن کا سامان اور ذاتی ضروریات',
    chartColor: '#9A5B25',
    defaultBudget: 7000,
  },
  {
    id: 'savings',
    label: 'Savings',
    labelUr: 'بچت اور کمیٹی (Savings)',
    description: 'Monthly Committee (BC), Gullak reserve, gold & emergency fund',
    descriptionUr: 'ماہانہ کمیٹی (BC)، گلک، سونا اور ایمرجنسی بچت',
    chartColor: '#15803D',
    defaultBudget: 10000,
  },
  {
    id: 'domestic_help',
    label: 'Domestic Help',
    labelUr: 'گھریلو ملازمہ',
    description: 'Maasi salary, laundry, ironing & local home services',
    descriptionUr: 'ماسی کی تنخواہ، استری، دھلائی اور گھریلو خدمات',
    chartColor: '#5B4B7A',
    defaultBudget: 8000,
  },
  {
    id: 'health',
    label: 'Health & Medicine',
    labelUr: 'صحت اور ادویات',
    description: 'Pharmacy, doctor visits, lab tests & family wellness',
    descriptionUr: 'دوائیاں، ڈاکٹر کی فیس اور میڈیکل ٹیسٹ',
    chartColor: '#993B4B',
    defaultBudget: 4000,
  },
  {
    id: 'education',
    label: 'Kids & Education',
    labelUr: 'بچوں کی تعلیم',
    description: 'School fees, van, books, stationery & academy tuition',
    descriptionUr: 'اسکول فیس، وین، کتابیں اور ٹیوشن',
    chartColor: '#2B6482',
    defaultBudget: 9000,
  },
  {
    id: 'family_misc',
    label: 'Family & Gifts',
    labelUr: 'خاندان اور تحائف',
    description: 'Guests, sweets, Eid/wedding gifts, rickshaw & miscellaneous',
    descriptionUr: 'مہمان نوازی، مٹھائی، تحائف اور متفرق اخراجات',
    chartColor: '#6B7280',
    defaultBudget: 6000,
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta>
);

export function getCategoryLabel(id: CategoryId, lang: LanguageCode): string {
  const meta = CATEGORY_MAP[id];
  if (!meta) return id;
  return lang === 'ur' ? meta.labelUr : meta.label;
}

export function getCategoryDesc(id: CategoryId, lang: LanguageCode): string {
  const meta = CATEGORY_MAP[id];
  if (!meta) return '';
  return lang === 'ur' ? meta.descriptionUr : meta.description;
}

export const DEFAULT_CATEGORY_BUDGETS: Record<CategoryId, number> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item.defaultBudget;
    return acc;
  },
  {} as Record<CategoryId, number>
);

export const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  labelUr: string;
  shortLabel: string;
  shortLabelUr: string;
}[] = [
  {
    id: 'cash',
    label: 'Cash (Purse)',
    labelUr: 'نقد (پرس)',
    shortLabel: 'Cash',
    shortLabelUr: 'نقد',
  },
  {
    id: 'upi',
    label: 'Easypaisa / JazzCash',
    labelUr: 'ایزی پیسہ / جاز کیش',
    shortLabel: 'Easypaisa',
    shortLabelUr: 'ایزی پیسہ',
  },
  {
    id: 'card',
    label: 'Bank / Card',
    labelUr: 'بینک / کارڈ',
    shortLabel: 'Bank',
    shortLabelUr: 'بینک',
  },
];

export function getPaymentMethodLabel(pm: PaymentMethod, lang: LanguageCode): string {
  const item = PAYMENT_METHODS.find((m) => m.id === pm);
  if (!item) return pm;
  return lang === 'ur' ? item.labelUr : item.label;
}

export function getPaymentMethodShort(pm: PaymentMethod, lang: LanguageCode): string {
  const item = PAYMENT_METHODS.find((m) => m.id === pm);
  if (!item) return pm;
  return lang === 'ur' ? item.shortLabelUr : item.shortLabel;
}

export const CURRENCIES: {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}[] = [
  { code: 'PKR', symbol: 'Rs ', label: 'Pakistani Rupee (PKR / Rs)', locale: 'en-PK' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka (৳)', locale: 'en-BD' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  { code: 'AED', symbol: 'AED ', label: 'UAE Dirham (AED)', locale: 'en-AE' },
];

export const QUICK_PRESETS: QuickPreset[] = [
  {
    label: 'Daily Milk & Yogurt',
    labelUr: 'تازہ دودھ اور دہی',
    title: 'Fresh Milk 2L & Yogurt',
    titleUr: 'تازہ دودھ (2 کلو) اور دہی',
    category: 'food',
    amount: 460,
    paymentMethod: 'cash',
  },
  {
    label: 'Fresh Sabzi & Fruits',
    labelUr: 'تازہ سبزی اور پھل',
    title: 'Fresh Vegetables & Seasonal Fruits',
    titleUr: 'تازہ سبزی، دھنیا اور موسمی پھل',
    category: 'food',
    amount: 850,
    paymentMethod: 'cash',
  },
  {
    label: 'Chakki Atta 20kg',
    labelUr: 'چکی کا آٹا (20 کلو)',
    title: 'Chakki Atta 20kg Bag',
    titleUr: 'چکی کا آٹا 20 کلو تھیلا',
    category: 'food',
    amount: 2150,
    paymentMethod: 'upi',
  },
  {
    label: 'Clothes Press',
    labelUr: 'کپڑوں کی استری',
    title: 'Clothes Ironing / Press',
    titleUr: 'کپڑوں کی استری اور دھلائی',
    category: 'domestic_help',
    amount: 350,
    paymentMethod: 'cash',
  },
  {
    label: 'Monthly Committee',
    labelUr: 'ماہانہ کمیٹی (BC)',
    title: 'Monthly Committee Savings',
    titleUr: 'ماہانہ کمیٹی (BC) کی قسط',
    category: 'savings',
    amount: 5000,
    paymentMethod: 'upi',
  },
  {
    label: 'Pharmacy',
    labelUr: 'میڈیکل اسٹور / دوائیاں',
    title: 'Pharmacy & Household Medicines',
    titleUr: 'میڈیکل اسٹور سے ضروری دوائیاں',
    category: 'health',
    amount: 950,
    paymentMethod: 'upi',
  },
];
