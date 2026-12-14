import type { StatusTone } from '@/types/ui';
import type { ReactNode } from 'react';

const tones: Record<StatusTone, string> = {
    success: 'border-[#c8dfcd] bg-[#edf5ee] text-[#216643]',
    warning: 'border-[#eadbb4] bg-[#fbf4df] text-[#80591c]',
    info: 'border-[#d7deeb] bg-[#eef1f8] text-[#435681]',
    danger: 'border-[#efdcd9] bg-[#faf0ef] text-[#934b46]',
    neutral: 'border-[#e2deda] bg-[#f4f2f0] text-[#6f6060]',
};

function statusTone(value = ''): StatusTone {
    const status = value.toUpperCase().replaceAll('-', '_');
    if (
        [
            'PAID',
            'COMPLETED',
            'DELIVERED',
            'ADDED',
            'ACCEPTED',
            'PUBLISHED',
            'VISIBLE',
            'ACTIVE',
            'APPROVED',
            'ENABLED',
            'REFUNDED',
            'SUCCESS',
            'LOGISTICS_STAFF',
        ].includes(status)
    )
        return 'success';
    if (
        [
            'FAILED',
            'REJECTED',
            'CANCELLED',
            'EXHAUSTED',
            'OUT_OF_STOCK',
            'BANNED',
            'OVERDUE',
            'ERROR',
        ].includes(status)
    )
        return 'danger';
    if (
        [
            'PENDING',
            'REQUESTED',
            'PENDING_APPROVAL',
            'AWAITING_ACTIVATION',
            'WAITING',
            'PAUSED',
            'DRAFT',
            'ECOMMERCE_EXECUTIVE',
        ].includes(status)
    )
        return 'warning';
    if (['PROCESSING', 'IN_DELIVERY', 'SCHEDULED', 'DELIVERY_STAFF'].includes(status))
        return 'info';
    return 'neutral';
}

export default function StatusBadge({
    children,
    status,
    tone = statusTone(status),
    className = '',
}: {
    status?: string;
    children: ReactNode;
    tone?: StatusTone;
    className?: string;
}) {
    return (
        <span
            className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-[5px] border border-solid px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}
        >
            {children}
        </span>
    );
}
