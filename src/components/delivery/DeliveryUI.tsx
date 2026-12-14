import type { DeliveryState } from '@/types/delivery/delivery';
import type { ReactNode } from 'react';
import StatusBadge from '@/components/common/StatusBadge';
import type { StatusTone } from '@/types/ui';

/** Khung nội dung cùng kiểu với trang Logistics: viền đen, tiêu đề + mô tả, phần phải tùy chọn. */
export function DeliverySection({ title, description, right, children }: {
    title: string; description?: string; right?: ReactNode; children: ReactNode;
}) {
    return (
        <section className="min-w-0 overflow-hidden rounded-xl border-2 border-black bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-store-line px-6 py-5">
                <div>
                    <h2 className="font-subheading text-lg font-bold">{title}</h2>
                    {description && <p className="mt-1 text-xs text-store-muted">{description}</p>}
                </div>
                {right}
            </div>
            {children}
        </section>
    );
}


const STATE: Record<DeliveryState, { tone: StatusTone; vi: string; en: string }> = {
    waiting: { tone: 'neutral', vi: 'Chờ nhận', en: 'Waiting' },
    inDelivery: { tone: 'warning', vi: 'Đang giao', en: 'In delivery' },
    overdue: { tone: 'danger', vi: 'Trễ hạn', en: 'Overdue' },
    delivered: { tone: 'success', vi: 'Đã giao', en: 'Delivered' },
    cancelled: { tone: 'neutral', vi: 'Đã hủy', en: 'Cancelled' },
};

export function DeliveryStatus({ state, vi }: { state: DeliveryState; vi: boolean }) {
    const item = STATE[state];
    return <StatusBadge tone={item.tone} className="whitespace-nowrap">{vi ? item.vi : item.en}</StatusBadge>;
}

export function Notice({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
    return (
        <p role={tone === 'error' ? 'alert' : 'status'}
            className={`rounded-[3px] border px-4 py-3 text-sm ${tone === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-green-300 bg-green-50 text-store-green'}`}>
            {children}
        </p>
    );
}

export function EmptyText({ children }: { children: ReactNode }) {
    return <p className="px-6 py-8 text-sm text-store-muted">{children}</p>;
}
