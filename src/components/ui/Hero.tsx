import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, ShieldCheck, Activity, ChevronDown } from 'lucide-react';

interface HeroMetric {
    value: string;
    label: string;
    detail: string;
}

export default async function Hero() {
    const t = await getTranslations('HomeEnhancements');
    const metrics = t.raw('hero_metrics') as HeroMetric[];

    return (
        <section className="relative min-h-svh flex flex-col justify-between pt-28 sm:pt-32 pb-6 overflow-hidden">
            {/* Center scrim keeps headline readable above the 3D backdrop */}
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_55%_45%_at_50%_45%,rgba(5,5,6,0.82)_15%,transparent_72%)]"
            />

            <div className="container mx-auto px-4 flex-1 flex items-center relative z-10">
                <div className="max-w-5xl mx-auto text-center w-full">
                    <div className="animate-fade-up inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-[11px] sm:text-xs font-medium uppercase tracking-[0.18em] text-gray-200 mb-8">
                        <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary" />
                        </span>
                        <ShieldCheck size={13} className="text-primary shrink-0" />
                        <span>{t('hero_badge')}</span>
                    </div>

                    <h1 className="animate-fade-up text-4xl sm:text-6xl lg:text-8xl font-semibold tracking-[-0.03em] leading-[1.02] mb-8 text-balance [animation-delay:80ms]">
                        <span className="block text-shimmer">
                            {t('hero_title_line1')}
                        </span>
                        <span className="block text-gradient-primary mt-2">
                            {t('hero_title_line2')}
                        </span>
                    </h1>

                    <p className="animate-fade-up text-base sm:text-lg lg:text-xl text-gray-300/90 leading-relaxed mb-10 max-w-2xl mx-auto text-pretty [animation-delay:160ms]">
                        {t('hero_subtitle')}
                    </p>

                    <div className="animate-fade-up flex flex-wrap items-center justify-center gap-4 [animation-delay:240ms]">
                        <Link
                            href="/contact"
                            className="btn-glow inline-flex items-center justify-center gap-2 bg-white text-[#0d0d0e] hover:bg-gray-100 px-8 py-3.5 rounded-full font-semibold text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            <span>{t('hero_primary_cta')}</span>
                            <ArrowRight size={18} />
                        </Link>
                        <Link
                            href="/solutions"
                            className="inline-flex items-center justify-center glass-card-strong hover:bg-white/10 active:scale-[0.98] text-white px-8 py-3.5 rounded-full font-semibold text-base transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                            {t('hero_secondary_cta')}
                        </Link>
                    </div>
                </div>
            </div>

            {/* Bottom HUD: metrics + scroll cue */}
            <div className="container mx-auto px-4 relative z-10">
                <div className="animate-fade-up border-t border-white/10 pt-5 [animation-delay:320ms]">
                    <div className="flex items-center justify-between text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-gray-400 mb-4">
                        <span className="inline-flex items-center gap-2">
                            <Activity size={12} className="text-emerald-400" />
                            {t('hero_panel_title')}
                        </span>
                        <span className="font-mono text-emerald-300/90 normal-case tracking-normal">
                            {t('hero_panel_status')}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-y-5 md:divide-x md:divide-white/10">
                        {metrics.map((metric, idx) => (
                            <div key={idx} className="px-2 md:px-6 text-left md:first:pl-0 md:last:pr-0">
                                <div className="text-2xl sm:text-3xl font-semibold font-mono text-gradient-primary tracking-tight mb-1">
                                    {metric.value}
                                </div>
                                <div className="text-xs font-medium text-gray-200 leading-snug mb-0.5">
                                    {metric.label}
                                </div>
                                <div className="text-[11px] text-gray-500 leading-snug">
                                    {metric.detail}
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 flex justify-center">
                        <span className="inline-flex flex-col items-center gap-1 text-[10px] uppercase tracking-[0.32em] text-gray-500">
                            {t('hero_scroll')}
                            <ChevronDown size={14} className="animate-bounce text-primary" />
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
