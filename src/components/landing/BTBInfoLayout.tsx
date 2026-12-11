import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import StorefrontLayout from '@/layouts/StorefrontLayout';
import { getRoleHome, ROUTES } from '@/router/routes';
import { useAuthStore } from '@/store/admin/authStore';
import LandingPersonalization from './LandingPersonalization';
import EditorialPhoto from './EditorialPhoto';
import IntroNavigation from './IntroNavigation';

type Props = {
    title: string;
    eyebrow: string;
    description: string;
    children: ReactNode;
    variant: 'why' | 'model';
};

export default function BTBInfoLayout({ title, eyebrow, description, children, variant }: Props) {
    const { t } = useTranslation('storefront');
    const photo = variant === 'why' ? 'market' : 'warehouse';
    const session = useAuthStore((state) => state.session);
    const restoring = useAuthStore((state) => state.restoring);
    const guest = !session && !restoring;
    const staff = session && session.user.role !== 'CUSTOMER';
    const primaryPath = guest ? ROUTES.REGISTER : staff ? getRoleHome(session.user.role) : ROUTES.CATALOG;
    const relatedPath = variant === 'why' ? ROUTES.BTB_MODEL : ROUTES.WHY_BTB;

    return (
        <StorefrontLayout rootClassName="flex min-h-dvh flex-col bg-store-green text-store-cream">
            <IntroNavigation />
            <section className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 sm:py-16">
                <div className="grid items-center gap-8 lg:has-[>img]:grid-cols-2">
                    <div className="max-w-4xl">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-store-yellow">{eyebrow}</p>
                        <h1 className="mt-3 font-heading text-[clamp(2.25rem,5vw,4.5rem)] leading-[1.13]">{title}</h1>
                        <p className="mt-5 max-w-2xl leading-relaxed text-store-cream/85">{description}</p>
                        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                            <Link to={primaryPath} className="inline-flex items-center gap-2 rounded-xl bg-store-yellow px-5 py-3 text-sm font-bold text-store-ink hover:bg-surface-yellow">
                                {t(guest ? 'introPages.start' : staff ? 'introPages.personal.workspace' : 'landing.live.browseCatalog')}
                                <ArrowRight size={17} aria-hidden="true" />
                            </Link>
                            <Link to={relatedPath} className="py-3 text-sm font-bold underline underline-offset-4 hover:text-store-yellow">
                                {t(variant === 'why' ? 'header.b2bModelPage' : 'header.whyBtbPage')}
                            </Link>
                        </div>
                    </div>
                    <EditorialPhoto photo={photo} loading="eager" className="aspect-[5/3] w-full rounded-xl object-cover" />
                </div>
            </section>
            {children}
            <LandingPersonalization />
        </StorefrontLayout>
    );
}
