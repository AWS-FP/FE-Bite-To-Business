import { ArrowUpRight, BriefcaseBusiness, ChevronDown, Info, Sparkles } from 'lucide-react';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { ROUTES } from '../../../router/routes';

const pages = [
    { path: ROUTES.LANDING, label: 'header.landingPage', Icon: Info },
    { path: ROUTES.WHY_BTB, label: 'header.whyBtbPage', Icon: Sparkles },
    { path: ROUTES.BTB_MODEL, label: 'header.b2bModelPage', Icon: BriefcaseBusiness },
] as const;

export default function AboutBusinessDropdown({
    active = false,
    onOpenChange,
}: {
    active?: boolean;
    onOpenChange?: (open: boolean) => void;
}) {
    const { t } = useTranslation('storefront');

    const [isOpen, setIsOpen] = useState(false);
    const setMenuOpen = useCallback((value: boolean) => {
        setIsOpen(value);
        onOpenChange?.(value);
    }, [onOpenChange]);

    const wrapperRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: globalThis.PointerEvent) => {
            if (!wrapperRef.current?.contains(event.target as Node)) {
                setMenuOpen(false);
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setMenuOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, setMenuOpen]);

    return (
        <div ref={wrapperRef} className="relative shrink-0">
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={isOpen}
                onClick={() => setMenuOpen(!isOpen)}
                className={`about-business-trigger inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border-0 px-2.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:underline ${
                    active
                        ? 'bg-store-yellow text-store-ink'
                        : 'bg-transparent text-store-cream hover:bg-white/10 hover:text-store-yellow'
                }`}
            >
                <Info size={14} aria-hidden="true" />

                <span>{t('header.aboutBusiness')}</span>

                <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>

            {isOpen && (
                <div
                    role="group"
                    aria-label={t('header.aboutBusiness')}
                    className="absolute left-0 top-[calc(100%+9px)] z-[80] w-[230px] overflow-hidden rounded-2xl border border-solid border-store-line bg-store-cream p-1.5 text-store-green shadow-sm"
                >
                    {pages.map(({ path, label, Icon }) => (
                        <NavLink end key={path} to={path} onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-3 text-xs font-bold text-store-green no-underline hover:bg-surface-green focus-visible:bg-surface-green focus-visible:outline-2 focus-visible:-outline-offset-2 aria-[current=page]:bg-store-yellow aria-[current=page]:text-store-ink">
                            <Icon size={16} aria-hidden="true" />
                            <span className="flex-1">{t(label)}</span>
                            <ArrowUpRight size={15} aria-hidden="true" />
                        </NavLink>
                    ))}
                </div>
            )}
        </div>
    );
}
