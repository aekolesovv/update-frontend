import type { GetStaticPaths, GetStaticProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { useState } from 'react';
import { formatDiscount, formatRubles, openProdamus, PERSONAL_TIERS, PersonalTier } from '@/utils/prodamus';
import styles from '@/styles/personal-checkout.module.scss';

export const getStaticPaths: GetStaticPaths = () => ({
    paths: PERSONAL_TIERS.map(tier => tier.paymentPath),
    fallback: false,
});

export const getStaticProps: GetStaticProps<{ tier: PersonalTier }> = ({ params }) => {
    const tier = PERSONAL_TIERS.find(option => String(option.lessons) === params?.lessons);
    return tier ? { props: { tier } } : { notFound: true };
};

export default function PersonalCheckout({ tier }: { tier: PersonalTier }) {
    const [unavailable, setUnavailable] = useState(false);
    const pay = () => setUnavailable(!openProdamus(tier));

    return (
        <main className="uyRoot">
            <Head>
                <title>{`${tier.label} · Оплата персональных занятий | Update You`}</title>
                <meta name="robots" content="noindex,follow" />
            </Head>
            <div className={styles.checkout}>
                <section className={styles.panel} aria-labelledby="checkout-title">
                    <p className="modal-eyebrow">Update You · Персональные занятия</p>
                    <h1 id="checkout-title" className="modal-title">{tier.label}</h1>
                    {tier.discount > 0 && (
                        <p className={styles.discount}><s>{formatRubles(tier.regularSum)}</s> · {formatDiscount(tier.discount)}</p>
                    )}
                    <p className={styles.amount}>{formatRubles(tier.sum)}</p>
                    {tier.discount > 0 && <p className={styles.unit}>{formatRubles(tier.perLesson)} за занятие</p>}
                    <button type="button" className="modal-submit" onClick={pay}>Перейти к оплате</button>
                    {unavailable && (
                        <p className={styles.notice} role="status">
                            Платёжная форма пока недоступна. <a href={tier.paymentPath}>Обновите страницу</a> или напишите на{' '}
                            <a href="mailto:support@updateyou.ru">support@updateyou.ru</a>.
                        </p>
                    )}
                    <Link className="modal-back" href="/#personal">← Все тарифы</Link>
                </section>
            </div>
        </main>
    );
}
