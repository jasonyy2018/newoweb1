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
        <section className="relative py-24 bg-[#0d0d0e] border-t border-white/10 overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-40 pointer-events-none" />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-[680px] mx-auto text-center mb-14">
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">
                        {t('faq_eyebrow')}
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4 text-balance">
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
