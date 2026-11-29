import type { ReactNode } from 'react';

export type StatusTone = 'success' | 'warning' | 'info' | 'danger' | 'neutral';
const tones: Record<StatusTone, string> = {
    success: 'border-[#c8dfcd] bg-[#edf5ee] text-[#216643]',
    warning: 'border-[#eadbb4] bg-[#fbf4df] text-[#80591c]',
    info: 'border-[#d7deeb] bg-[#eef1f8] text-[#435681]',
    danger: 'border-[#efdcd9] bg-[#faf0ef] text-[#934b46]',
    neutral: 'border-[#e2deda] bg-[#f4f2f0] text-[#6f6060]',
};

export default function StatusBadge({ children, tone = 'neutral', className = '' }: {
    children: ReactNode; tone?: StatusTone; className?: string;
}) {
    return <span className={`inline-flex w-fit max-w-full items-center rounded-[5px] border border-solid px-2.5 py-1 text-[11px] font-semibold ${tones[tone]} ${className}`}>{children}</span>;
}
