import { getTranslations, setRequestLocale } from 'next-intl/server';
import SolutionsSection from '@/components/ui/SolutionsSection';
import TaglineReveal from '@/components/ui/TaglineReveal';
import DeliveryProcess from '@/components/ui/DeliveryProcess';
import Testimonials from '@/components/ui/Testimonials';
import FaqSection from '@/components/ui/FaqSection';
import FinalCtaSection from '@/components/ui/FinalCtaSection';
import ScrollProgress from '@/components/ui/ScrollProgress';
import ImmersiveStage from '@/components/immersive/ImmersiveStage';
import type { ExperienceData } from '@/components/immersive/types';
import { SOLUTION_SLUGS } from '@/lib/siteData';

export default async function Home({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    setRequestLocale(locale);

    const tHome = await getTranslations({ locale, namespace: 'HomeEnhancements' });
    const tExp = await getTranslations({ locale, namespace: 'Experience' });
    const tSolutions = await getTranslations({ locale, namespace: 'Solutions' });

    const experienceData: ExperienceData = {
        locale,
        scenes: [
            {
                label: tExp('dock_city'),
                eyebrow: tExp('city_eyebrow'),
                titleLine1: tExp('city_title_line1'),
                titleLine2: tExp('city_title_line2'),
                description: tExp('city_desc'),
            },
            {
                label: tExp('dock_core'),
                eyebrow: tExp('core_eyebrow'),
                titleLine1: tExp('core_title'),
                titleLine2: '',
                description: tExp('core_desc'),
            },
            {
                label: tExp('dock_grid'),
                eyebrow: tExp('grid_eyebrow'),
                titleLine1: tExp('grid_title'),
                titleLine2: '',
                description: tExp('grid_desc'),
            },
        ],
        ui: {
            citySolutionsLabel: tExp('city_solutions_label'),
            autoRotate: tExp('ui_auto_rotate'),
            quality: tExp('ui_quality'),
            qualityHigh: tExp('ui_quality_high'),
            qualityLow: tExp('ui_quality_low'),
            screenshot: tExp('ui_screenshot'),
            hide: tExp('ui_hide'),
            show: tExp('ui_show'),
            hintDrag: tExp('hint_drag'),
            hintZoom: tExp('hint_zoom'),
            hintSwitch: tExp('hint_switch'),
            hintHide: tExp('hint_hide'),
            panelTitle: tExp('solutions_panel_title'),
            panelCta: tExp('solutions_panel_cta'),
            close: tExp('close'),
            loading: tExp('loading'),
            enter: tExp('enter'),
            posterHint: tExp('poster_hint'),
            scrollExplore: tExp('scroll_explore'),
        },
        solutions: SOLUTION_SLUGS.map((id) => ({
            id,
            title: tSolutions(`items.${id}.title`),
            desc: tSolutions(`items.${id}.desc`),
            benefit: tSolutions(`items.${id}.benefit`),
        })),
        primaryCta: { label: tHome('hero_primary_cta'), href: '/contact' },
        secondaryCta: { label: tHome('hero_secondary_cta'), href: '/solutions' },
    };

    return (
        <div className="relative bg-[#050506] text-white min-h-screen overflow-clip">
            <ScrollProgress />
            <ImmersiveStage data={experienceData} />

            <div className="relative z-10">
                <SolutionsSection />
                <TaglineReveal text={tHome('tagline_text')} />
                <DeliveryProcess />
                <Testimonials />
                <FaqSection />
                <FinalCtaSection />
            </div>
        </div>
    );
}
