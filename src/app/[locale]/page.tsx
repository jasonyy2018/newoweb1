import { getTranslations, setRequestLocale } from 'next-intl/server';
import Hero from '@/components/ui/Hero';
import SolutionsSection from '@/components/ui/SolutionsSection';
import TaglineReveal from '@/components/ui/TaglineReveal';
import DeliveryProcess from '@/components/ui/DeliveryProcess';
import Testimonials from '@/components/ui/Testimonials';
import FaqSection from '@/components/ui/FaqSection';
import FinalCtaSection from '@/components/ui/FinalCtaSection';
import HomeBackdropLoader from '@/components/three/HomeBackdropLoader';
import ScrollProgress from '@/components/ui/ScrollProgress';

export default async function Home({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: 'HomeEnhancements' });

    return (
        <div className="relative bg-[#050506] text-white min-h-screen overflow-clip">
            <HomeBackdropLoader />
            <ScrollProgress />

            <div className="relative z-10">
                <Hero />
                <SolutionsSection />
                <TaglineReveal text={t('tagline_text')} />
                <DeliveryProcess />
                <Testimonials />
                <FaqSection />
                <FinalCtaSection />
            </div>
        </div>
    );
}
