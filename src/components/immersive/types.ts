export interface SolutionCard {
    id: string;
    title: string;
    desc: string;
    benefit: string;
}

export interface SceneCopy {
    label: string;
    eyebrow: string;
    titleLine1: string;
    titleLine2: string;
    description: string;
}

export interface ExperienceUiCopy {
    citySolutionsLabel: string;
    autoRotate: string;
    quality: string;
    qualityHigh: string;
    qualityLow: string;
    screenshot: string;
    hide: string;
    show: string;
    hintDrag: string;
    hintZoom: string;
    hintSwitch: string;
    hintHide: string;
    panelTitle: string;
    panelCta: string;
    close: string;
    loading: string;
    enter: string;
    posterHint: string;
    scrollExplore: string;
}

export interface ExperienceData {
    locale: string;
    scenes: [SceneCopy, SceneCopy, SceneCopy];
    ui: ExperienceUiCopy;
    solutions: SolutionCard[];
    primaryCta: { label: string; href: string };
    secondaryCta: { label: string; href: string };
}
