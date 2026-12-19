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
        <section className="relative min-h-svh py-28 flex flex-col justify-center overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_65%_50%_at_50%_50%,rgba(5,5,6,0.76)_15%,transparent_78%)]"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary mb-4">
                        {t('process_eyebrow')}
                    </p>
                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.02em] mb-5 text-balance">
                        <span className="text-gradient-primary">{t('process_title')}</span>
                    </h2>
                    <p className="text-base sm:text-lg text-gray-400 leading-relaxed text-pretty">
                        {t('process_subtitle')}
                    </p>
                </div>

                <div className="relative grid md:grid-cols-3 gap-5">
                    {/* Glowing connector line on desktop */}
                    <div
                        aria-hidden="true"
                        className="hidden md:block absolute top-[72px] left-[14%] right-[14%] h-px divider-glow pointer-events-none"
                    />
                    {steps.map((item, idx) => (
                        <Reveal key={item.step} delay={idx * 100} className="h-full">
                            <SpotlightCard className="glass-card hover:border-primary/40 rounded-3xl p-8 flex flex-col justify-between h-full min-h-[300px] transition-colors duration-300">
                                <div>
                                    <div className="flex items-baseline justify-between mb-8">
                                        <span className="font-mono text-6xl font-semibold leading-none text-white/[0.08]">
                                            {String(idx + 1).padStart(2, '0')}
                                        </span>
                                        <span className="font-mono text-[11px] font-semibold text-primary bg-primary/10 border border-primary/30 px-3 py-1 rounded-full glow-primary">
                                            STEP {item.step}
                                        </span>
                                    </div>
                                    <h3 className="text-xl sm:text-2xl font-semibold text-white mb-3 tracking-tight">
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
