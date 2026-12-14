import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import LandingHeader from './LandingHeader';
import Footer from '@/layouts/Footer';
import './introHero.css';

export default function BTBInfoLayout({ children }: { children: ReactNode }) {
    const { t } = useTranslation('storefront');

    return (
        <div className="intro-site flex min-h-dvh flex-col">
            <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-store-yellow focus:px-3 focus:py-2 focus:text-store-ink">
                {t('skipToContent')}
            </a>
            <LandingHeader />
            <main id="main-content" tabIndex={-1} className="intro-main flex-1">
                {children}
            </main>
            <Footer />
        </div>
    );
}
