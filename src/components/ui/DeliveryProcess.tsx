import { getTranslations } from 'next-intl/server';
import { CheckCircle2 } from 'lucide-react';
import Reveal from './Reveal';
import SpotlightCard from './SpotlightCard';

interface ProcessStep {
    step: string;
    title: string;
    desc: string;
    deliverable: string;
}

export default async function DeliveryProcess() {
    const t = await getTranslations('HomeEnhancements');
    const steps = t.raw('process_steps') as ProcessStep[];

    return (
        <section className="relative py-24 bg-[#0d0d0e] text-white border-y border-white/10 overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-40 pointer-events-none" />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-[680px] mx-auto text-center mb-16">
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">
                        {t('process_eyebrow')}
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4 text-balance">
                        <span className="text-gradient-primary">{t('process_title')}</span>
                    </h2>
                    <p className="text-base text-gray-400 leading-relaxed text-pretty">
                        {t('process_subtitle')}
                    </p>
                </div>

                <div className="relative grid md:grid-cols-3 gap-6">
                    {/* Glowing connector line on desktop */}
                    <div
                        aria-hidden="true"
                        className="hidden md:block absolute top-[52px] left-[16%] right-[16%] h-px divider-glow pointer-events-none"
                    />
                    {steps.map((item, idx) => (
                        <Reveal key={item.step} delay={idx * 100}>
                            <SpotlightCard className="glass-card hover:border-primary/40 rounded-2xl p-8 flex flex-col justify-between h-full transition-colors duration-300">
                                <div>
                                    <span className="inline-flex items-center font-mono text-xs font-semibold text-primary bg-primary/10 border border-primary/30 px-2.5 py-1 rounded-lg mb-6 glow-primary">
                                        STEP {item.step}
                                    </span>
                                    <h3 className="text-xl font-semibold text-white mb-3 tracking-tight">
                                        {item.title}
                                    </h3>
                                    <p className="text-sm text-gray-400 leading-relaxed mb-8 text-pretty">
                                        {item.desc}
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-white/10 flex items-start gap-2 text-xs text-gray-200">
                                    <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                                    <span>{item.deliverable}</span>
                                </div>
                            </SpotlightCard>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
