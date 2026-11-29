import type { ButtonHTMLAttributes } from 'react';
import AdminIcon from './AdminIcon';
import type { AdminIconName } from './AdminIcon';
import Button from '@/components/common/Button';

interface AdminButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    tone?: 'primary' | 'danger' | 'subtleDanger' | 'plain';
    icon?: AdminIconName;
    busy?: boolean;
}

export default function AdminButton({
    children,
    tone = 'plain',
    icon,
    busy,
    className = '',
    disabled,
    ...props
}: AdminButtonProps) {
    return (
        <Button
            type="button"
            {...props}
            disabled={disabled || busy}
            aria-busy={busy || undefined}
            variant={tone === 'primary' ? 'secondary' : tone === 'plain' ? 'outline' : 'dangerOutline'}
            size="lg"
            data-tone={tone}
            className={`admin-button ${className}`}
        >
            {busy && (
                <AdminIcon name="refresh" className="animate-spin motion-reduce:animate-none" />
            )}
            {!busy && icon && <AdminIcon name={icon} />}
            {children}
        </Button>
    );
}
