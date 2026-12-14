import { FileText, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
    dryCategoryKeys,
    freshCategoryKeys,
    getCatalogSearchPath,
} from '../constants/catalogNavigation';
import { ROUTES } from '../router/routes';
import { env } from '../lib/env';

export default function Footer({ showLogo = true }: { showLogo?: boolean }) {
    const { t } = useTranslation('storefront');

    return (
        <footer className="border-0 border-t border-solid border-white/10 bg-store-dark font-body text-store-placeholder">
            <div className="mx-auto max-w-[1440px] px-5 pt-14 pb-10">
                <div className="grid grid-cols-2 gap-7 md:grid-cols-12 md:gap-10">
                    {/* Column 1: Logo & Certifications */}
                    <div className="col-span-2 md:col-span-4">
                        <Link
                            to={ROUTES.HOME}
                            className="flex w-fit items-center gap-3 text-white no-underline"
                        >
                            {showLogo && <img
                                src="/images/storefront/brand-logo.png"
                                alt="Bite to Business"
                                width={92}
                                height={62}
                                className="block h-auto w-[92px] object-contain"
                            />}
                            <span className="brand-name flex flex-col text-[20px] leading-[1.1]">
                                <span>Bite to</span>
                                <span>Business</span>
                            </span>
                        </Link>

                        <p className="mt-4 max-w-[320px] text-xs leading-relaxed text-store-placeholder">
                            {t('footer.description')}
                        </p>

                        <div className="mt-5 flex flex-wrap items-center gap-2">
                            <span className="rounded-md border border-solid border-white/20 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white">
                                VietGAP
                            </span>
                            <span className="rounded-md border border-solid border-white/20 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white">
                                GlobalGAP
                            </span>
                            <span className="rounded-md border border-solid border-white/20 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white">
                                ISO 22000 / HACCP
                            </span>
                        </div>
                        <div className="mt-5 flex flex-col items-start gap-3 text-xs">
                            <a href={`${env.apiBaseUrl.replace(/\/$/, '')}/api/catalog/price-list.pdf`} className="inline-flex items-center gap-2 text-store-cream no-underline hover:text-store-yellow">
                                <FileText size={20} className="shrink-0" aria-hidden="true" /> {t('header.priceList')}
                            </a>
                            <a href="/documents/TCVN11892-1_2017_916963.pdf" download="TCVN11892-1_2017_916963.pdf" className="inline-flex items-center gap-2 text-store-cream no-underline hover:text-store-yellow">
                                <ShieldCheck size={20} className="shrink-0" aria-hidden="true" /> {t('header.certifications')}
                            </a>
                        </div>
                    </div>

                    {/* Column 2: Fresh Produce */}
                    <div className="min-w-0 md:col-span-3">
                        <h3 className="m-0 font-subheading text-sm font-bold text-store-yellow">
                            {t('footer.freshHeading')}
                        </h3>
                        <ul className="mt-4 list-none space-y-2.5 p-0 text-xs">
                            {freshCategoryKeys.map((key) => {
                                const label = t(`categories.${key}`);
                                return (
                                    <li key={key}>
                                        <Link
                                            to={getCatalogSearchPath(label)}
                                            className="text-store-muted-light no-underline hover:text-store-yellow"
                                        >
                                            {label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {/* Column 3: Dry Goods, Dairy & Barista */}
                    <div className="min-w-0 md:col-span-3">
                        <h3 className="m-0 font-subheading text-sm font-bold text-store-yellow">
                            {t('footer.dryHeading')}
                        </h3>
                        <ul className="mt-4 list-none space-y-2.5 p-0 text-xs">
                            {dryCategoryKeys.map((key) => {
                                const label = t(`categories.${key}`);
                                return (
                                    <li key={key}>
                                        <Link
                                            to={getCatalogSearchPath(label)}
                                            className="text-store-muted-light no-underline hover:text-store-yellow"
                                        >
                                            {label}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>

                    {/* Column 4: Contact Support at GitHub */}
                    <div className="col-span-2">
                        <h3 className="m-0 font-subheading text-sm font-bold text-store-yellow">
                            {t('footer.supportHeading')}
                        </h3>
                        <a
                            href="https://github.com/AWS-FP"
                            target="_blank"
                            rel="noreferrer"
                            aria-label="GitHub Repository"
                            className="mt-4 inline-flex h-20 w-20 items-center justify-center rounded-xl bg-white p-2 text-store-ink shadow-md transition-transform hover:scale-105"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="h-14 w-14 fill-current"
                                aria-hidden="true"
                            >
                                <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                                />
                            </svg>
                        </a>
                    </div>
                </div>

                <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-0 border-t border-solid border-white/10 pt-6 text-[11px] text-white/75">
                    <span>{t('footer.copyright')}</span>
                    <span>{t('footer.educationalNote')}</span>
                </div>
            </div>
        </footer>
    );
}
