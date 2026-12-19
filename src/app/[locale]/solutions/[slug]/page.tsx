import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import SolutionDetailClient from '@/components/ui/client/SolutionDetailClient';
import EnterpriseJsonLd from '@/components/geo/EnterpriseJsonLd';
import { getGeoSolution } from '@/lib/geo/geoData';
import { SOLUTION_SLUGS, getSolutionImage } from '@/lib/siteData';
import { buildPageMetadata } from '@/lib/seo';

function isSolutionSlug(slug: string): boolean {
    return (SOLUTION_SLUGS as readonly string[]).includes(slug);
}

export function generateStaticParams() {
    return SOLUTION_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
    params
}: {
    params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
    const { locale, slug } = await params;
    if (!isSolutionSlug(slug)) return { title: 'Not Found' };

    const t = await getTranslations({ locale, namespace: 'Solutions' });
    const title = t(`items.${slug}.title`);
    const description = t(`items.${slug}.desc`);

    return buildPageMetadata({
        locale,
        path: `/solutions/${slug}`,
        title,
        description,
        image: getSolutionImage(slug),
    });
}

export default async function SolutionDetail({ params }: { params: Promise<{ locale: string, slug: string }> }) {
    const { locale, slug } = await params;
    if (!isSolutionSlug(slug)) {
        notFound();
    }
    setRequestLocale(locale);

    const t = await getTranslations({ locale, namespace: 'Solutions' });
    const tCommon = await getTranslations({ locale, namespace: 'Common' });

    const solution = {
        id: slug,
        title: t(`items.${slug}.title`),
        desc: t(`items.${slug}.full_desc`),
        benefit: t(`items.${slug}.benefit`),
        features: t.raw(`items.${slug}.features`) as string[],
        image: getSolutionImage(slug)
    };

    const geo = getGeoSolution(slug, locale);

    return (
        <>
            <EnterpriseJsonLd
                type="service"
                breadcrumbs={[
                    { name: 'Home', url: `/${locale}` },
                    { name: tCommon('solutions'), url: `/${locale}/solutions` },
                    { name: solution.title, url: `/${locale}/solutions/${slug}` },
                ]}
                service={{
                    name: solution.title,
                    description: solution.desc,
                    serviceType: 'Enterprise Artificial Intelligence Solution',
                    url: `/${locale}/solutions/${slug}`,
                    image: solution.image,
                }}
                faqs={geo?.faqs || []}
            />
            <SolutionDetailClient
                solution={solution}
                geo={geo}
                locale={locale}
            />
        </>
    );
}
