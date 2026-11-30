import { twMerge } from 'tailwind-merge';

const base = 'inline-flex min-w-0 items-center justify-center gap-2 rounded-lg border border-solid font-body text-sm font-semibold leading-5 transition-colors !outline-none !shadow-none disabled:cursor-not-allowed disabled:opacity-50';

const variants = {
    primary: 'border-store-green bg-store-green text-white enabled:hover:bg-store-dark focus-visible:!bg-store-dark focus-visible:!border-store-yellow',
    secondary: 'border-store-ink bg-store-yellow text-store-ink enabled:hover:bg-surface-yellow focus-visible:!bg-surface-yellow focus-visible:!border-store-green',
    outline: 'border-store-line bg-white text-store-green enabled:hover:bg-surface-green focus-visible:!bg-surface-green focus-visible:!border-store-green',
    danger: 'border-red-700 bg-red-700 text-white enabled:hover:bg-red-800 focus-visible:!bg-red-800 focus-visible:!border-store-yellow',
    dangerOutline: 'border-red-200 bg-rose-50 text-red-700 enabled:hover:bg-rose-100 focus-visible:!bg-rose-100 focus-visible:!border-red-700',
    ghost: 'border-transparent bg-transparent text-store-green enabled:hover:bg-surface-green focus-visible:!bg-surface-green focus-visible:!border-store-sage',
} as const;

const sizes = {
    sm: 'min-h-8 px-3 py-1.5 text-xs',
    md: 'min-h-10 px-4 py-2',
    lg: 'min-h-11 px-5 py-2.5',
    icon: 'size-9 shrink-0 p-0',
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

/** Shared visual styles, also usable on links that navigate rather than submit. */
export function buttonClasses(variant: ButtonVariant = 'outline', size: ButtonSize = 'md', className = '') {
    return twMerge(base, variants[variant], sizes[size], className);
}
