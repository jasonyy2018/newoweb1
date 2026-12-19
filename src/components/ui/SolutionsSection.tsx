import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { BarChart, MessageSquare, Eye, TrendingUp, Zap, Cpu, ArrowRight } from 'lucide-react';
import Reveal from './Reveal';
import SpotlightCard from './SpotlightCard';

export default async function SolutionsSection() {
    const t = await getTranslations('Solutions');
    const tCommon = await getTranslations('Common');

    const solutionKeys = [
        { id: 'data-analytics', icon: BarChart },
        { id: 'nlp', icon: MessageSquare },
        { id: 'computer-vision', icon: Eye },
        { id: 'predictive-analytics', icon: TrendingUp },
        { id: 'intelligent-automation', icon: Zap },
        { id: 'custom-ai-models', icon: Cpu },
    ];

    const solutions = solutionKeys.map((item) => ({
        ...item,
        title: t(`items.${item.id}.title`),
        desc: t(`items.${item.id}.desc`),
        benefit: t(`items.${item.id}.benefit`),
    }));

    return (
        <section id="services" className="relative min-h-svh py-28 flex flex-col justify-center overflow-hidden">
            <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_70%_55%_at_50%_50%,rgba(5,5,6,0.78)_10%,transparent_78%)]"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-3xl mx-auto text-center mb-16 sm:mb-20">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-primary mb-4">
                        {tCommon('solutions')}
                    </p>
                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-[-0.02em] mb-5 text-balance">
                        <span className="text-gradient-primary">AI {tCommon('solutions')}</span>
                    </h2>
                    <p className="text-base sm:text-lg text-gray-400 leading-relaxed text-pretty">
                        {t('solutions_subtitle')}
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {solutions.map((item, index) => (
                        <Reveal key={item.id} delay={(index % 3) * 90} className="h-full">
                            <SpotlightCard className="glass-card hover:border-primary/40 rounded-3xl p-7 sm:p-8 h-full min-h-[270px] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_24px_70px_-24px_rgba(255,122,0,0.5)] group flex flex-col justify-between">
                                <div>
                                    <div className="flex justify-between items-start mb-7">
                                        <div className="w-11 h-11 bg-gradient-to-br from-primary/25 to-amber-500/10 border border-primary/30 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors duration-300 shrink-0">
                                            <item.icon size={21} />
                                        </div>
                                        <span className="font-mono text-4xl sm:text-5xl font-semibold text-white/[0.08] group-hover:text-primary/25 transition-colors duration-300 leading-none">
                                            {String(index + 1).padStart(2, '0')}
                                        </span>
                                    </div>
                                    <span className="inline-block text-[11px] font-medium bg-primary/10 text-secondary border border-primary/25 px-2.5 py-1 rounded-full mb-3">
                                        {item.benefit}
                                    </span>
                                    <h3 className="text-xl sm:text-2xl font-semibold text-white mb-3 tracking-tight">
                                        {item.title}
                                    </h3>
                                    <p className="text-sm text-gray-400 leading-relaxed text-pretty">
                                        {item.desc}
                                    </p>
                                </div>

                                <Link
                                    href={`/solutions/${item.id}`}
                                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-200 group-hover:text-primary transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md w-fit"
                                >
                                    <span>{tCommon('learnMore')}</span>
                                    <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform duration-300" />
                                </Link>
                            </SpotlightCard>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
