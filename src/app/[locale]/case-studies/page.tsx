import type { Metadata } from 'next';
import Image from 'next/image';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/routing';
import Reveal from '@/components/ui/Reveal';
import HeroBackdrop from '@/components/ui/HeroBackdrop';
import { CASE_SLUGS, getCaseImage } from '@/lib/siteData';
import { buildPageMetadata } from '@/lib/seo';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Cases' });
    const tCommon = await getTranslations({ locale, namespace: 'Common' });
    return buildPageMetadata({
        locale,
        path: '/case-studies',
        title: tCommon('cases'),
        description: t('hero_desc'),
    });
}

export default async function CaseStudiesPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'Cases' });
    const tCommon = await getTranslations({ locale, namespace: 'Common' });

    const cases = CASE_SLUGS.map((slug) => ({
        slug,
        title: t(`items.${slug}.title`),
        category: t(`items.${slug}.category`),
        desc: t(`items.${slug}.desc`),
        image: getCaseImage(slug),
    }));

    return (
        <div className="min-h-screen">
            <section className="bg-[#0d0d0e] pt-32 pb-24 relative overflow-hidden">
                <HeroBackdrop />
                <div className="container mx-auto px-4 relative z-10">
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                        {tCommon('success')} <span className="text-gradient-primary">{tCommon('cases_title')}</span>
                    </h1>
                    <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                        {t('hero_desc')}
                    </p>
                </div>
            </section>

            <div className="py-24 bg-light">
                <div className="container mx-auto px-4">
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
                        {cases.map((item, index) => (
                            <Reveal
                                key={item.slug}
                                delay={(index % 3) * 100}
                                className="bg-white rounded-[2.5rem] overflow-hidden shadow-xl hover:shadow-2xl transition-all group border border-gray-100 h-full flex flex-col"
                            >
                                <div className="aspect-4/3 overflow-hidden relative text-left bg-gray-100">
                                    <Image
                                        src={item.image}
                                        alt={item.title}
                                        fill
                                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                                        className="object-cover group-hover:scale-110 transition-transform duration-500"
                                    />
                                    <div className="absolute top-6 left-6">
                                        <span className="px-4 py-2 bg-white/90 backdrop-blur-md rounded-full text-xs font-bold text-primary shadow-lg uppercase tracking-wider">
                                            {item.category}
                                        </span>
                                    </div>
                                </div>
                                <div className="p-8 text-left flex flex-col grow">
                                    <h3 className="text-2xl font-bold text-dark mb-4 group-hover:text-primary transition-colors">
                                        {item.title}
                                    </h3>
                                    <p className="text-gray-500 mb-8 line-clamp-3 leading-relaxed grow">
                                        {item.desc}
                                    </p>
                                    <Link
                                        href={`/case-studies/${item.slug}`}
                                        className="inline-flex items-center font-bold text-primary group/link"
                                    >
                                        {t('view_more')}
                                        <ArrowRight size={20} className="ml-2 group-hover/link:translate-x-1 transition-transform" />
                                    </Link>
                                </div>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
