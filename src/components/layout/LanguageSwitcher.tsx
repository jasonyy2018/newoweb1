'use client';

import { useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/i18n/routing';

const LOCALE_LABELS: Record<string, string> = {
    zh: '简体中文',
    en: 'English',
    ja: '日本語',
};

export default function LanguageSwitcher() {
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();

    const switchLocale = (nextLocale: string) => {
        if (nextLocale === locale) return;
        router.replace(pathname, { locale: nextLocale });
    };

    return (
        <div className="flex space-x-2" role="group" aria-label="Language">
            {['zh', 'en', 'ja'].map((loc) => (
                <button
                    key={loc}
                    type="button"
                    onClick={() => switchLocale(loc)}
                    aria-label={LOCALE_LABELS[loc]}
                    aria-current={locale === loc ? 'true' : undefined}
                    className={`px-2 py-1 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        locale === loc ? 'text-secondary font-bold' : 'text-white hover:text-secondary'
                    }`}
                >
                    {loc.toUpperCase()}
                </button>
            ))}
        </div>
    );
}
