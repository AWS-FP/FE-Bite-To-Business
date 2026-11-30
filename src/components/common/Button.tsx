import { LoaderCircle } from 'lucide-react';
import type { ComponentPropsWithRef, ReactNode } from 'react';
import { buttonClasses, type ButtonSize, type ButtonVariant } from '@/constants/buttonUi';

interface ButtonProps extends ComponentPropsWithRef<'button'> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
    icon?: ReactNode;
}

/** Presentation only. The caller owns all action and request state. */
export default function Button({ type = 'button', variant = 'outline', size = 'md', loading = false,
    icon, disabled, children, className, ...props }: ButtonProps) {
    return (
        <button {...props} type={type} disabled={disabled || loading}
            aria-busy={loading || props['aria-busy']}
            className={buttonClasses(variant, size, className)}>
            {loading ? <LoaderCircle size={16} className="shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : icon}
            {children}
        </button>
    );
}
