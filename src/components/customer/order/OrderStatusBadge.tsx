import StatusBadge from '@/components/common/StatusBadge';
import { orderDisplayStatus } from '@/utils/orderStatus';
/** One pill for the customer: order status combined with payment status. */
export default function OrderStatusBadge({
    status,
    paymentStatus,
    size = 'md',
}: {
    status: string;
    paymentStatus: string | null | undefined;
    size?: 'sm' | 'md';
}) {
    const { label, tone } = orderDisplayStatus(status, paymentStatus);
    return <StatusBadge tone={tone === 'done' || tone === 'paid' ? 'success' : tone === 'cancelled' ? 'danger' : tone === 'pending' ? 'warning' : 'info'}
        className={size === 'sm' ? 'shrink-0' : 'shrink-0 text-sm'}>{label}</StatusBadge>;
}
