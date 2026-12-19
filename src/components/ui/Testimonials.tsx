import { getTranslations } from 'next-intl/server';
import { Quote, Star } from 'lucide-react';
import Reveal from './Reveal';
import SpotlightCard from './SpotlightCard';

export default async function Testimonials() {
    const t = await getTranslations('Testimonials');

    const testimonialItems = [0, 1, 2].map((i) => ({
        name: t(`items.${i}.name`),
        position: t(`items.${i}.position`),
        content: t(`items.${i}.content`),
        stars: 5,
    }));

    const partnerLogos = [
        'SHANGHAI PRECISION',
        'EASTGRID ENERGY',
        'YANGTZE LOGISTICS',
        'HUAGANG FINTECH',
    ];

    return (
        <section className="relative min-h-svh py-28 flex flex-col justify-center overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_65%_50%_at_50%_50%,rgba(5,5,6,0.8)_15%,transparent_80%)]"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary mb-4">
                        {t('section_title')}
                    </p>
                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.02em] mb-5 text-balance">
                        <span className="text-gradient-primary">{t('title')}</span>
                    </h2>
                    <p className="text-base sm:text-lg text-gray-400 leading-relaxed text-pretty">
                        {t('subtitle')}
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-5">
                    {testimonialItems.map((item, index) => (
                        <Reveal as="article" key={index} delay={index * 80} className="h-full">
                            <SpotlightCard className="glass-card hover:border-primary/40 p-8 rounded-3xl relative flex flex-col justify-between h-full min-h-[280px] transition-colors duration-300">
                                <div>
                                    <Quote className="absolute top-6 right-6 text-white/10 w-9 h-9" />

                                    <div className="flex gap-1 mb-5" aria-label="5 out of 5 stars">
                                        {[...Array(item.stars)].map((_, i) => (
                                            <Star key={i} size={15} className="text-amber-400 fill-amber-400" />
                                        ))}
                                    </div>

                                    <p className="text-base text-gray-200 leading-relaxed mb-8 relative z-10 text-pretty">
                                        &ldquo;{item.content}&rdquo;
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-white/10">
                                    <h3 className="font-semibold text-sm text-white">{item.name}</h3>
                                    <p className="text-xs text-gray-400 mt-0.5">{item.position}</p>
                                </div>
                            </SpotlightCard>
                        </Reveal>
                    ))}
                </div>

                {/* Enterprise Partner Strip */}
                <div className="mt-14 pt-10 border-t border-white/10">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 items-center text-center">
                        {partnerLogos.map((partner) => (
                            <div
                                key={partner}
                                className="py-3 px-4 rounded-2xl glass-card text-[11px] sm:text-xs font-mono font-semibold tracking-[0.2em] text-gray-400 hover:text-white hover:border-primary/30 transition-colors duration-300"
                            >
                                {partner}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
