import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import SolutionsSection from '@/components/ui/SolutionsSection';
import { buildPageMetadata } from '@/lib/seo';
import HeroBackdrop from '@/components/ui/HeroBackdrop';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Common' });
    return buildPageMetadata({
        locale,
        path: '/solutions',
        title: t('solutions'),
        description: t('hero_desc'),
    });
}

export default async function SolutionsPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'Common' });

    return (
        <div className="bg-white">
            <div className="bg-[#0d0d0e] pt-40 pb-20 relative overflow-hidden">
                <HeroBackdrop />
                <div className="container mx-auto px-4 relative z-10">
                    <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
                        <span className="text-gradient-primary">{t('solutions')}</span>
                    </h1>
                    <p className="text-xl text-gray-400 max-w-2xl">
                        {t('hero_desc')}
                    </p>
                </div>
            </div>
            <SolutionsSection />
        </div>
    );
}
