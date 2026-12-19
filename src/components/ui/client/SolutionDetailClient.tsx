import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { AdBanner } from '@/components/ads';
import GeoExecutiveVerdict from '@/components/geo/GeoExecutiveVerdict';
import Reveal from '@/components/ui/Reveal';
import HeroBackdrop from '@/components/ui/HeroBackdrop';
import type { GeoSolutionEntry } from '@/lib/geo/geoData';

export default async function SolutionDetailClient({
    solution,
    geo,
    locale = 'en',
}: {
    solution: {
        id: string;
        title: string;
        desc: string;
        benefit: string;
        features: string[];
        image: string;
    };
    geo?: GeoSolutionEntry | null;
    locale?: string;
}) {
    const t = await getTranslations({ locale, namespace: 'Solutions' });
    const tCommon = await getTranslations({ locale, namespace: 'Common' });

    return (
        <div className="min-h-screen">
            {/* Hero Section */}
            <section className="bg-[#0d0d0e] pt-32 pb-24 relative overflow-hidden">
                <HeroBackdrop />
                <div className="container mx-auto px-4 relative z-10">
                    <div className="grid lg:grid-cols-2 gap-12 items-center">
                        <div className="animate-fade-up max-w-3xl">
                            <Link
                                href="/solutions"
                                className="text-primary font-medium mb-6 flex items-center hover:underline"
                            >
                                ← {tCommon('solutions')}
                            </Link>
                            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6 leading-tight">
                                <span className="text-gradient-primary">{solution.title}</span>
                            </h1>
                            <p className="text-xl text-gray-300 leading-relaxed">
                                {solution.desc}
                            </p>
                        </div>
                        <div className="animate-fade-up relative rounded-3xl overflow-hidden shadow-2xl aspect-4/3 border border-white/10 bg-white/5 [animation-delay:120ms]">
                            <Image
                                src={solution.image}
                                alt={solution.title}
                                fill
                                sizes="(min-width: 1024px) 50vw, 100vw"
                                priority
                                className="object-cover"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* GEO Executive Verdict Block (Position 0 for AI Search & Decision Makers) */}
            {geo && (
                <section className="bg-dark/95 py-6 -mt-8 relative z-20 border-b border-white/10">
                    <div className="container mx-auto px-4 max-w-6xl">
                        <GeoExecutiveVerdict
                            locale={locale}
                            directConclusion={geo.verdict}
                            metrics={geo.metrics}
                            verifiedStandard={geo.protocol}
                        />
                    </div>
                </section>
            )}

            {/* Content Section */}
            <section className="py-24 bg-white">
                <div className="container mx-auto px-4">
                    <div className="grid md:grid-cols-2 gap-16 items-center">
                        <Reveal direction="left">
                            <h2 className="text-3xl font-bold text-dark mb-8">{tCommon('cases_title')}</h2>
                            <div className="grid grid-cols-1 gap-6">
                                {solution.features && solution.features.map((feature: string, index: number) => (
                                    <div key={index} className="flex items-center p-6 bg-light rounded-2xl border border-gray-100">
                                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary mr-4 shrink-0">
                                            <CheckCircle2 size={20} />
                                        </div>
                                        <span className="text-lg text-gray-700 font-medium">{feature}</span>
                                    </div>
                                ))}
                            </div>
                        </Reveal>
                        <Reveal
                            direction="right"
                            className="bg-dark p-12 rounded-3xl text-white relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 p-8 opacity-10">
                                <ArrowRight size={120} />
                            </div>
                            <div className="relative z-10">
                                <div className="text-primary font-bold mb-4">{t('highlight_benefit')}</div>
                                <h3 className="text-3xl font-bold mb-6">{solution.benefit}</h3>
                                <p className="text-gray-400 mb-8 leading-relaxed">
                                    {solution.desc}
                                </p>
                                <Link
                                    href="/contact"
                                    className="inline-block bg-primary text-white px-8 py-3 rounded-full font-bold hover:bg-primary/90 transition-all"
                                >
                                    {tCommon('consult')}
                                </Link>
                            </div>
                        </Reveal>
                    </div>
                </div>
            </section>

            {/* 广告位: 内容和CTA之间 */}
            <AdBanner position="between-sections" />

            {/* CTA Section */}
            <section className="py-24 bg-light">
                <div className="container mx-auto px-4 text-center">
                    <h2 className="text-4xl font-bold text-dark mb-6">{t('cta_title')}</h2>
                    <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
                        {t('cta_subtitle')}
                    </p>
                    <Link
                        href="/contact"
                        className="bg-primary text-white px-12 py-4 rounded-full font-bold text-lg hover:shadow-xl hover:shadow-primary/20 transition-all inline-block"
                    >
                        {t('cta_button')}
                    </Link>
                </div>
            </section>
        </div>
    );
}
