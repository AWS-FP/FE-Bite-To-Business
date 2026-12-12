import { Children, isValidElement, useEffect, useRef, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { selectUi } from '@/constants/selectUi';
import { useTranslation } from 'react-i18next';
import { dropdownPosition } from '@/utils/dropdownPosition';

type OptionProps = {
    value?: string;
    children?: ReactNode;
    disabled?: boolean;
    'data-search'?: string;
    'data-pinned'?: boolean;
};
type SelectProps = {
    label?: string;
    ariaLabel?: string;
    value: string;
    onValueChange: (next: string) => void;
    children: ReactNode;
    className?: string;
    disabled?: boolean;
    /** When enabled, search appears inside the dropdown (not in every Select). */
    searchable?: boolean;
    searchPlaceholder?: string;
    emptyMessage?: string;
};

function optionText(value: ReactNode): string {
    if (Array.isArray(value)) return value.map(optionText).join('');
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    if (isValidElement<{ children?: ReactNode }>(value)) return optionText(value.props.children);
    return '';
}

function normalizeSearch(value: string) {
    return value
        .toLocaleLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .trim();
}

/** Accessible, searchable-on-demand portal select. The list cannot be clipped by card overflow. */
export default function Select({
    label,
    ariaLabel,
    value,
    onValueChange,
    children,
    className = '',
    disabled = false,
    searchable = false,
    searchPlaceholder,
    emptyMessage,
}: SelectProps) {
    const { i18n } = useTranslation();
    const english = i18n.resolvedLanguage?.startsWith('en');
    const tr = (vi: string, en: string) => english ? en : vi;
    const options = Children.toArray(children)
        .filter(
            (node): node is ReactElement<OptionProps> =>
                isValidElement<OptionProps>(node) && node.type === 'option',
        )
        .map((node) => ({
            value: String(node.props.value ?? optionText(node.props.children)),
            label: optionText(node.props.children),
            pinned: node.props['data-pinned'],
            searchText: String(node.props['data-search'] ?? ''),
            disabled: Boolean(node.props.disabled),
        }));

    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [position, setPosition] = useState<ReturnType<typeof dropdownPosition> | null>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const menu = useRef<HTMLDivElement>(null);
    const searchInput = useRef<HTMLInputElement>(null);
    const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const selected = options.find((option) => option.value === value) ?? options[0];
    const term = normalizeSearch(search);
    const visibleOptions =
        searchable && term
            ? options.filter(
                  (option) =>
                      option.pinned || option.value &&
                      normalizeSearch(`${option.label} ${option.searchText}`).includes(term),
              )
            : options;
    const selectedIndex = visibleOptions.findIndex(option => !option.disabled && option.value === value);
    const firstEnabled = visibleOptions.findIndex(option => !option.disabled);
    const lastEnabled = visibleOptions.reduce((last, option, index) => option.disabled ? last : index, -1);

    function closeMenu() {
        setOpen(false);
        setSearch('');
    }

    function openMenu() {
        if (disabled) return;
        if (open) {
            closeMenu();
            return;
        }
        const rect = trigger.current?.getBoundingClientRect();
        if (!rect) return;
        const preferredHeight = Math.min(256, Math.max(64, options.length * 48)) + (searchable ? 64 : 14);
        setPosition(dropdownPosition(rect, 220, preferredHeight));
        setSearch('');
        setOpen(true);
    }

    function choose(next: string) {
        onValueChange(next);
        closeMenu();
        trigger.current?.focus({ preventScroll: true });
    }

    useEffect(() => {
        if (!open) return;
        if (searchable) searchInput.current?.focus({ preventScroll: true });
        else optionRefs.current[selectedIndex >= 0 ? selectedIndex : firstEnabled]?.focus({ preventScroll: true });
        const outside = (event: globalThis.PointerEvent) => {
            const node = event.target as Node;
            if (!trigger.current?.contains(node) && !menu.current?.contains(node)) closeMenu();
        };
        const keyboard = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                closeMenu();
                trigger.current?.focus({ preventScroll: true });
            }
        };
        const closeOnScroll = (event: Event) => {
            if (!menu.current?.contains(event.target as Node)) closeMenu();
        };
        const focusOutside = (event: FocusEvent) => {
            const node = event.target as Node;
            if (!trigger.current?.contains(node) && !menu.current?.contains(node)) closeMenu();
        };
        document.addEventListener('focusin', focusOutside);
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', keyboard);
        window.addEventListener('scroll', closeOnScroll, true);
        const closeOnResize = () => closeMenu();
        window.addEventListener('resize', closeOnResize);
        return () => {
            document.removeEventListener('focusin', focusOutside);
            document.removeEventListener('pointerdown', outside);
            document.removeEventListener('keydown', keyboard);
            window.removeEventListener('scroll', closeOnScroll, true);
            window.removeEventListener('resize', closeOnResize);
        };
    }, [open, searchable, selectedIndex, firstEnabled]);

    return (
        <div className={`relative min-w-0 ${className}`}>
            {label && (
                <span className="mb-1.5 block text-xs font-bold text-[#43634e]">{label}</span>
            )}
            <button
                type="button"
                ref={trigger}
                disabled={disabled}
                aria-label={ariaLabel ?? label}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={openMenu}
                onKeyDown={(event) => {
                    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                        event.preventDefault();
                        openMenu();
                    }
                }}
                className={selectUi.selectTrigger}
            >
                <span className="min-w-0 truncate">{selected?.label || '—'}</span>
                <ChevronDown
                    size={17}
                    className={`shrink-0 text-[#276747] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
                />
            </button>
            {open && position &&
                createPortal(
                    <div
                        ref={menu}
                        style={{
                            position: 'fixed',
                            ...position,
                            zIndex: 250,
                        }}
                        className={`${selectUi.selectPanel} flex flex-col overflow-hidden`}
                    >
                        {searchable && (
                            <div className={`${selectUi.selectSearch} mb-1.5 shrink-0`}>
                                <Search size={16} className="shrink-0 text-[#47745b]" />
                                <input
                                    ref={searchInput}
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                    placeholder={searchPlaceholder ?? tr('Tìm kiếm...', 'Search...')}
                                    aria-label={searchPlaceholder ?? tr('Tìm kiếm', 'Search')}
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowDown' && visibleOptions.length) {
                                            event.preventDefault();
                                            optionRefs.current[firstEnabled]?.focus({ preventScroll: true });
                                        }
                                        if (
                                            event.key === 'Enter' &&
                                            visibleOptions.length === 1 &&
                                            !visibleOptions[0].disabled
                                        ) {
                                            event.preventDefault();
                                            choose(visibleOptions[0].value);
                                        }
                                    }}
                                    className={selectUi.selectSearchInput}
                                />
                                {search && (
                                    <button
                                        type="button"
                                        aria-label={tr('Xóa tìm kiếm', 'Clear search')}
                                        className="grid size-7 shrink-0 place-items-center rounded-md !border-0 bg-transparent text-store-muted !outline-none !shadow-none hover:bg-surface-green focus-visible:!bg-surface-green"
                                        onClick={() => {
                                            setSearch('');
                                            searchInput.current?.focus();
                                        }}
                                    >
                                        <X size={15} />
                                    </button>
                                )}
                            </div>
                        )}
                        <div
                            role="listbox"
                            aria-label={ariaLabel ?? label ?? tr('Lựa chọn', 'Options')}
                            className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
                        >
                            {visibleOptions.map((option, index) => (
                                <button
                                    key={`${option.value}-${index}`}
                                    ref={(element) => {
                                        optionRefs.current[index] = element;
                                    }}
                                    type="button"
                                    role="option"
                                    aria-selected={option.value === value}
                                    disabled={option.disabled}
                                    onClick={() => choose(option.value)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                                            event.preventDefault();
                                            const direction = event.key === 'ArrowDown' ? 1 : -1;
                                            for (let offset = 1; offset <= visibleOptions.length; offset++) {
                                                const next = (index + direction * offset + visibleOptions.length) % visibleOptions.length;
                                                if (!visibleOptions[next].disabled) {
                                                    optionRefs.current[next]?.focus();
                                                    break;
                                                }
                                            }
                                        }
                                        if (event.key === 'Home') {
                                            event.preventDefault();
                                            optionRefs.current[firstEnabled]?.focus({ preventScroll: true });
                                        }
                                        if (event.key === 'End') {
                                            event.preventDefault();
                                            optionRefs.current[lastEnabled]?.focus({ preventScroll: true });
                                        }
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            event.preventDefault();
                                            choose(option.value);
                                        }
                                    }}
                                    className={selectUi.selectOption}
                                >
                                    <span className="min-w-0 break-words">{option.label}</span>
                                    {option.value === value && (
                                        <Check size={16} className="shrink-0 text-[#205b3b]" />
                                    )}
                                </button>
                            ))}
                            {visibleOptions.length === 0 && (
                                <p className="px-3 py-5 text-center text-sm text-[#687d70]">
                                    {emptyMessage ?? tr('Không tìm thấy kết quả', 'No matches found')}
                                </p>
                            )}
                        </div>
                    </div>,
                    document.body,
                )}
        </div>
    );
}
