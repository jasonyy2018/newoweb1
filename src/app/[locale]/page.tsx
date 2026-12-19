import { getTranslations, setRequestLocale } from 'next-intl/server';
import Hero from '@/components/ui/Hero';
import SolutionsSection from '@/components/ui/SolutionsSection';
import TaglineReveal from '@/components/ui/TaglineReveal';
import DeliveryProcess from '@/components/ui/DeliveryProcess';
import Testimonials from '@/components/ui/Testimonials';
import FaqSection from '@/components/ui/FaqSection';
import FinalCtaSection from '@/components/ui/FinalCtaSection';
import { AdBanner } from '@/components/ads';

export default async function Home({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'HomeEnhancements' });

    return (
        <>
            <Hero />
            <SolutionsSection />
            <TaglineReveal text={t('tagline_text')} />
            <DeliveryProcess />
            <AdBanner position="between-sections" />
            <Testimonials />
            <FaqSection />
            <FinalCtaSection />
        </>
    );
}
