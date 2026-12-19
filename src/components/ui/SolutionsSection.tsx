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
        <section id="services" className="relative py-24 bg-[#0d0d0e] text-white overflow-hidden">
            <div aria-hidden="true" className="absolute inset-0 bg-grid bg-grid-fade opacity-50 pointer-events-none" />
            <div
                aria-hidden="true"
                className="absolute top-1/3 -left-40 w-[420px] h-[420px] rounded-full bg-primary/10 blur-[130px] pointer-events-none"
            />
            <div className="container mx-auto px-4 relative z-10">
                <div className="max-w-[680px] mx-auto text-center mb-16">
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">
                        {tCommon('solutions')}
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight mb-4 text-balance">
                        <span className="text-gradient-primary">AI {tCommon('solutions')}</span>
                    </h2>
                    <p className="text-base text-gray-400 leading-relaxed text-pretty">
                        {t('solutions_subtitle')}
                    </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {solutions.map((item, index) => (
                        <Reveal key={item.id} delay={(index % 3) * 90}>
                            <SpotlightCard className="glass-card hover:border-primary/40 rounded-2xl p-8 h-full transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_20px_60px_-20px_rgba(255,122,0,0.45)] group flex flex-col justify-between">
                                <div>
                                    <div className="flex justify-between items-start gap-3 mb-6">
                                        <div className="w-12 h-12 bg-gradient-to-br from-primary/25 to-amber-500/10 border border-primary/30 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors duration-300 shrink-0">
                                            <item.icon size={24} />
                                        </div>
                                        <span className="text-xs font-medium bg-primary/10 text-secondary border border-primary/25 px-2.5 py-1 rounded-lg">
                                            {item.benefit}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-semibold text-white mb-3 tracking-tight">
                                        {item.title}
                                    </h3>
                                    <p className="text-sm text-gray-400 mb-6 leading-relaxed text-pretty">
                                        {item.desc}
                                    </p>
                                </div>

                                <Link
                                    href={`/solutions/${item.id}`}
                                    className="text-sm font-semibold text-gray-200 group-hover:text-primary inline-flex items-center gap-1.5 transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                                >
                                    <span>{tCommon('learnMore')}</span>
                                    <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]" />
                                </Link>
                            </SpotlightCard>
                        </Reveal>
                    ))}
                </div>
            </div>
        </section>
    );
}
