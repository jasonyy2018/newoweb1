import { getTranslations } from 'next-intl/server';
import FaqAccordion from './FaqAccordion';

interface FaqItem {
    q: string;
    a: string;
}

export default async function FaqSection() {
    const t = await getTranslations('HomeEnhancements');
    const faqs = t.raw('faqs') as FaqItem[];

    const faqJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
                '@type': 'Answer',
                text: item.a,
            },
        })),
    };

    return (
        <section className="relative py-28 overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(5,5,6,0.82)_20%,transparent_80%)]"
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-3xl mx-auto text-center mb-14">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary mb-4">
                        {t('faq_eyebrow')}
                    </p>
                    <h2 className="text-3xl sm:text-5xl font-semibold tracking-[-0.02em] mb-5 text-balance">
                        <span className="text-gradient-primary">{t('faq_title')}</span>
                    </h2>
                    <p className="text-base text-gray-400 leading-relaxed text-pretty">
                        {t('faq_subtitle')}
                    </p>
                </div>

                <FaqAccordion items={faqs} />
            </div>
        </section>
    );
}
