import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { Users, Zap, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { AdBanner } from '@/components/ads';
import GeoExecutiveVerdict from '@/components/geo/GeoExecutiveVerdict';
import Reveal from '@/components/ui/Reveal';
import HeroBackdrop from '@/components/ui/HeroBackdrop';

interface CaseResult {
    label: string;
    value: string;
    desc: string;
}

export default async function CaseDetailClient({
    caseData,
    locale = 'en',
}: {
    caseData: {
        title: string;
        client: string;
        category: string;
        challenge: string;
        solution: string;
        results: CaseResult[];
        features: string[];
        image: string;
    };
    locale?: string;
}) {
    const t = await getTranslations({ locale, namespace: 'Cases' });
    const tCommon = await getTranslations({ locale, namespace: 'Common' });

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="bg-[#0d0d0e] pt-32 pb-24 relative overflow-hidden">
                <HeroBackdrop />
                <div className="container mx-auto px-4 relative z-10">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div className="animate-fade-up max-w-4xl">
                            <div className="flex items-center space-x-4 mb-6">
                                <span className="px-4 py-1.5 glass-card text-primary border border-primary/30 rounded-full text-sm font-bold">
                                    {caseData.category}
                                </span>
                            </div>
                            <h1 className="text-4xl md:text-6xl font-bold text-white mb-8 leading-tight">
                                <span className="text-gradient-primary">{caseData.title}</span>
                            </h1>
                            <div className="flex flex-wrap gap-8 text-gray-300">
                                <div className="flex items-center">
                                    <Users size={20} className="mr-2 text-primary" />
                                    <span>{t('client')}: {caseData.client}</span>
                                </div>
                            </div>
                        </div>
                        <div className="animate-fade-up relative rounded-3xl overflow-hidden shadow-2xl aspect-4/3 border border-white/10 bg-white/5 [animation-delay:120ms]">
                            <Image
                                src={caseData.image}
                                alt={caseData.title}
                                fill
                                sizes="(min-width: 1024px) 50vw, 100vw"
                                priority
                                className="object-cover"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Results Grid */}
            <section className="py-12 bg-white -mt-12 relative z-20">
                <div className="container mx-auto px-4">
                    <div className="grid md:grid-cols-3 gap-6">
                        {caseData.results && caseData.results.map((result: CaseResult, index: number) => (
                            <Reveal
                                key={index}
                                delay={index * 100}
                                className="bg-white p-8 rounded-3xl shadow-xl border border-gray-100 text-center"
                            >
                                <div className="text-4xl font-bold text-primary mb-2">{result.value}</div>
                                <div className="text-dark font-bold mb-1">{result.label}</div>
                                <div className="text-sm text-gray-500">{result.desc}</div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </section>

            {/* Content Details */}
            <section className="py-16 bg-white">
                <div className="container mx-auto px-4">
                    {/* Enterprise GEO Verdict */}
                    <div className="mb-12">
                        <GeoExecutiveVerdict
                            locale={locale}
                            badgeTitle="AI Case Verdict (Position 0)"
                            protocolText={`Client Verified: ${caseData.client} • 2026 Production`}
                            verdictTitle="Deployment Impact & Measured ROI Summary:"
                            directConclusion={caseData.solution}
                            metrics={(caseData.results || []).slice(0, 3).map((r: CaseResult) => ({
                                label: r.label,
                                value: r.value,
                                subtext: r.desc,
                            }))}
                            verifiedStandard={`Benchmarked in live enterprise deployment environment for ${caseData.client}.`}
                            ctaText="Explore Similar Case Solution"
                            ctaHref="/contact"
                        />
                    </div>

                    <div className="grid lg:grid-cols-3 gap-16">
                        <div className="lg:col-span-2 space-y-16">
                            <Reveal>
                                <h2 className="text-3xl font-bold text-dark mb-6 flex items-center">
                                    <span className="w-8 h-1 bg-primary mr-4"></span>
                                    {t('challenge')}
                                </h2>
                                <p className="text-xl text-gray-600 leading-relaxed italic">
                                    &ldquo;{caseData.challenge}&rdquo;
                                </p>
                                {/* 内容中广告位 */}
                                <AdBanner position="in-content" className="mt-8" />
                            </Reveal>

                            <Reveal>
                                <h2 className="text-3xl font-bold text-dark mb-6 flex items-center">
                                    <span className="w-8 h-1 bg-primary mr-4"></span>
                                    {t('solution')}
                                </h2>
                                <div className="text-lg text-gray-600 leading-relaxed bg-light p-8 rounded-3xl border border-gray-100">
                                    {caseData.solution}
                                </div>
                            </Reveal>
                        </div>

                        <div className="lg:col-span-1">
                            <div className="bg-dark rounded-3xl p-10 text-white sticky top-32">
                                <h3 className="text-2xl font-bold mb-8 flex items-center">
                                    <Zap className="text-primary mr-3" />
                                    {t('core_tech')}
                                </h3>
                                <ul className="space-y-6">
                                    {caseData.features && caseData.features.map((feature: string, index: number) => (
                                        <li key={index} className="flex items-start">
                                            <div className="w-6 h-6 bg-primary/20 rounded-full flex items-center justify-center text-primary mr-4 mt-1 shrink-0">
                                                <div className="w-2 h-2 bg-primary rounded-full"></div>
                                            </div>
                                            <span className="text-gray-300 font-medium">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                                <Link
                                    href="/contact"
                                    className="w-full mt-12 bg-primary text-white py-4 rounded-xl font-bold flex items-center justify-center group hover:bg-primary/90 transition-all"
                                >
                                    {tCommon('consult')}
                                    <ArrowRight size={20} className="ml-2 group-hover/link:translate-x-1 transition-transform" />
                                </Link>
                            </div>
                            {/* 侧边栏广告位 */}
                            <div className="mt-8">
                                <AdBanner position="sidebar" />
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
