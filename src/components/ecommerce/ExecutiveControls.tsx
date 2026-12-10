import Pagination from '@/components/common/Pagination';
import StatusBadge from '@/components/common/StatusBadge';

export { default as ExecutiveSelect } from '@/components/common/Select';

export function ExecutivePagination({
    page,
    totalPages,
    onChange,
    tr,
    loading = false,
}: {
    page: number;
    totalPages: number;
    onChange: (next: number) => void;
    tr: (vi: string, en: string) => string;
    loading?: boolean;
}) {
    return <Pagination page={page} totalPages={totalPages} onPageChange={onChange} loading={loading} ariaLabel={tr('Phân trang', 'Pagination')} />;
}

export function ExecutiveBadge({ status, label }: { status: string; label?: string }) {
    const safe = (status ?? '').toUpperCase();
    const warm = ['PENDING_APPROVAL', 'PENDING', 'DRAFT', 'REVIEWING'].includes(safe);
    const good = ['PUBLISHED', 'APPROVED', 'VISIBLE', 'COMPLETED', 'ADDED', 'ACTIVE', 'ENABLED'].includes(safe);
    return <StatusBadge tone={good ? 'success' : warm ? 'warning' : 'neutral'} className="tracking-wide">{label ?? safe.replace(/_/g, ' ')}</StatusBadge>;
}

export function ExecutiveFeedback({ message, error }: { message?: string; error?: boolean }) {
    if (!message) return null;
    return (
        <p
            role={error ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-[#c9e8cb] bg-[#eff9ef] text-[#246445]'}`}
        >
            {message}
        </p>
    );
}
