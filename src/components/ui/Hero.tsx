import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { ArrowRight, ShieldCheck, Activity } from 'lucide-react';
import HeroSceneLoader from '@/components/three/HeroSceneLoader';

interface HeroMetric {
    value: string;
    label: string;
    detail: string;
}

export default async function Hero() {
    const t = await getTranslations('HomeEnhancements');
    const metrics = t.raw('hero_metrics') as HeroMetric[];

    return (
        <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden bg-[#0d0d0e] text-white border-b border-white/10">
            {/* Architectural grid + ambient glows */}
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-grid bg-grid-fade opacity-80"
            />
            <div
                aria-hidden="true"
                className="absolute -top-40 left-1/4 w-[560px] h-[560px] rounded-full bg-primary/20 blur-[140px] pointer-events-none animate-pulse-glow"
            />
            <div
                aria-hidden="true"
                className="absolute bottom-[-40%] left-[-10%] w-[420px] h-[420px] rounded-full bg-amber-500/10 blur-[120px] pointer-events-none"
            />
            <div
                aria-hidden="true"
                className="absolute bottom-0 inset-x-0 h-px divider-glow pointer-events-none"
            />

            {/* Interactive WebGL scene (lazy, progressive enhancement) */}
            <HeroSceneLoader />

            <div className="container mx-auto px-4 relative z-10">
                <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
                    {/* Left Copy Column */}
                    <div className="lg:col-span-7 max-w-[680px]">
                        <div className="animate-fade-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-xs font-medium text-gray-200 mb-6">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
                            </span>
                            <ShieldCheck size={14} className="text-primary shrink-0" />
                            <span>{t('hero_badge')}</span>
                        </div>

                        <h1 className="animate-fade-up text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] mb-6 text-balance [animation-delay:80ms]">
                            <span className="block text-shimmer">
                                {t('hero_title_line1')}
                            </span>
                            <span className="block text-secondary mt-2">
                                {t('hero_title_line2')}
                            </span>
                        </h1>

                        <p className="animate-fade-up text-base sm:text-lg text-gray-300/90 leading-relaxed mb-8 max-w-[640px] text-pretty [animation-delay:160ms]">
                            {t('hero_subtitle')}
                        </p>

                        <div className="animate-fade-up flex flex-wrap items-center gap-4 [animation-delay:240ms]">
                            <Link
                                href="/contact"
                                className="btn-glow inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary via-orange-500 to-amber-500 hover:brightness-110 text-white px-6 py-3 rounded-xl font-semibold text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                            >
                                <span>{t('hero_primary_cta')}</span>
                                <ArrowRight size={18} />
                            </Link>
                            <Link
                                href="/solutions"
                                className="inline-flex items-center justify-center glass-card-strong hover:bg-white/10 active:scale-[0.98] text-white px-6 py-3 rounded-xl font-semibold text-base transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                                {t('hero_secondary_cta')}
                            </Link>
                        </div>
                    </div>

                    {/* Right Production Benchmarks Panel */}
                    <div className="animate-fade-up lg:col-span-5 [animation-delay:200ms]">
                        <div className="glass-card-strong rounded-2xl p-6 shadow-2xl glow-primary">
                            <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
                                <span className="text-sm font-semibold text-white">
                                    {t('hero_panel_title')}
                                </span>
                                <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-1 rounded-full">
                                    <Activity size={12} />
                                    {t('hero_panel_status')}
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {metrics.map((metric, idx) => (
                                    <div
                                        key={idx}
                                        className="bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-xl p-4 transition-colors duration-300"
                                    >
                                        <div className="text-2xl sm:text-3xl font-semibold font-mono text-gradient-primary tracking-tight mb-1.5">
                                            {metric.value}
                                        </div>
                                        <div className="text-xs font-medium text-gray-200 leading-snug mb-1">
                                            {metric.label}
                                        </div>
                                        <div className="text-xs text-gray-400">
                                            {metric.detail}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
