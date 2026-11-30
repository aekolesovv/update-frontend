/* Prodamus payform integration.
 * The widget script (widget.prodamus.ru/src/init.js) is loaded in _app and
 * exposes window.payformInit(domain, params), which opens a full-screen
 * payment iframe over the page and removes itself on close. */

declare global {
    interface Window {
        payformInit?: (domain: string, params: Record<string, unknown>) => void;
    }
}

export const PRODAMUS_DOMAIN = process.env.NEXT_PUBLIC_PRODAMUS_PAYFORM_DOMAIN || '';

export const prodamusReady = (): boolean =>
    typeof window !== 'undefined' && typeof window.payformInit === 'function' && !!PRODAMUS_DOMAIN;

export interface ProdamusOrder {
    /** Amount in rubles. */
    sum: number;
    /** Prefix identifying the plan in payment notifications. */
    orderId: string;
    /** Line-item name shown on the payform. */
    name: string;
    customerPhone?: string;
    customerEmail?: string;
}

/** Opens the Prodamus payment iframe. Returns false if the widget isn't ready. */
export const openProdamus = ({ sum, orderId, name, customerPhone, customerEmail }: ProdamusOrder): boolean => {
    if (!prodamusReady()) return false;
    const params: Record<string, unknown> = {
        order_id: `${orderId}-${Date.now()}-${window.crypto.getRandomValues(new Uint32Array(1))[0].toString(36)}`,
        currency: 'rub',
        products: [{ name, price: sum, quantity: 1 }],
    };
    if (customerPhone) params.customer_phone = customerPhone;
    if (customerEmail) params.customer_email = customerEmail;
    window.payformInit!(PRODAMUS_DOMAIN, params);
    return true;
};

/** Parse a price env var, falling back to a default if missing/invalid. */
const price = (raw: string | undefined, fallback: number): number => {
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : fallback;
};

/** Charged amounts come from .env (NEXT_PUBLIC_PRICE_*); defaults mirror the pricing cards. */
export const PLAN_PAYMENTS: Record<'plan-1' | 'plan-3' | 'plan-6', { sum: number; orderId: string; name: string }> = {
    'plan-1': { sum: price(process.env.NEXT_PUBLIC_PRICE_PLAN_1M, 8000), orderId: 'club-1m', name: 'Update You — подписка на 1 месяц' },
    'plan-3': { sum: price(process.env.NEXT_PUBLIC_PRICE_PLAN_3M, 21600), orderId: 'club-3m', name: 'Update You — подписка на 3 месяца' },
    'plan-6': { sum: price(process.env.NEXT_PUBLIC_PRICE_PLAN_6M, 40800), orderId: 'club-6m', name: 'Update You — подписка на 6 месяцев' },
};

const singleLessonPrice = 4000;
const numberFormat = new Intl.NumberFormat('ru-RU');
export const formatRubles = (amount: number): string => `${numberFormat.format(amount)}\u00a0₽`;
export const formatDiscount = (percent: number): string => `−${numberFormat.format(percent)}%`;

export const PERSONAL_TIERS = [
    { lessons: 1, label: '1 занятие', discount: 0 },
    { lessons: 4, label: '4 занятия', discount: 5 },
    { lessons: 8, label: '8 занятий', discount: 7.5 },
    { lessons: 16, label: '16 занятий', discount: 15 },
    { lessons: 24, label: '24 занятия', discount: 20 },
    { lessons: 32, label: '32 занятия', discount: 25 },
].map(({ lessons, label, discount }) => {
    const regularSum = lessons * singleLessonPrice;
    const sum = regularSum * (100 - discount) / 100;
    return {
        lessons, label, discount, regularSum, sum,
        perLesson: sum / lessons,
        orderId: `personal-${lessons}`,
        name: `Персональные занятия — ${label}`,
        paymentPath: `/pay/personal/${lessons}`,
    };
});

export type PersonalTier = (typeof PERSONAL_TIERS)[number];
