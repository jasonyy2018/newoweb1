// Single source of truth for solution / case-study slugs and imagery.
// Used by listing pages, detail pages, sitemap and structured data.

export const SOLUTION_SLUGS = [
    'data-analytics',
    'nlp',
    'computer-vision',
    'predictive-analytics',
    'intelligent-automation',
    'custom-ai-models',
] as const;

export const CASE_SLUGS = [
    'manufacturing-quality-control',
    'smart-retail-recommendation',
    'predictive-maintenance-wind-farm',
    'fintech-risk-assessment',
    'logistics-route-optimization',
    'precision-agriculture-yield',
    'smart-education-personalized',
    'smart-grid-management',
    'real-estate-valuation-ai',
    'media-sentiment-analysis',
    'hotel-guest-experience',
    'drone-powerline-inspection',
] as const;

export const SOLUTION_IMAGES: Record<string, string> = {
    'data-analytics': 'https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?auto=format&fit=crop&w=1200&q=80',
    'nlp': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
    'computer-vision': 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=1200&q=80',
    'predictive-analytics': 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
    'intelligent-automation': 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
    'custom-ai-models': 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
};

export const CASE_IMAGES: Record<string, string> = {
    'manufacturing-quality-control': 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
    'smart-retail-recommendation': 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&q=80',
    'predictive-maintenance-wind-farm': 'https://images.unsplash.com/photo-1548337138-e87d889cc369?auto=format&fit=crop&w=1200&q=80',
    'fintech-risk-assessment': 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    'logistics-route-optimization': 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1200&q=80',
    'precision-agriculture-yield': 'https://images.unsplash.com/photo-1560493676-04071c5f467b?auto=format&fit=crop&w=1200&q=80',
    'smart-education-personalized': 'https://images.unsplash.com/photo-1501504905252-473c47e087f8?auto=format&fit=crop&w=1200&q=80',
    'smart-grid-management': 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80',
    'real-estate-valuation-ai': 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1200&q=80',
    'media-sentiment-analysis': 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1200&q=80',
    'hotel-guest-experience': 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
    'drone-powerline-inspection': 'https://images.unsplash.com/photo-1506941433945-99a2aa4bd50a?auto=format&fit=crop&w=1200&q=80',
};

export const DEFAULT_SOLUTION_IMAGE =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80';

export const DEFAULT_CASE_IMAGE =
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80';

export function getSolutionImage(slug: string): string {
    return SOLUTION_IMAGES[slug] || DEFAULT_SOLUTION_IMAGE;
}

export function getCaseImage(slug: string): string {
    return CASE_IMAGES[slug] || DEFAULT_CASE_IMAGE;
}
