import { displayReference } from '@/utils/orderReference';
import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '@/components/common/Button';
import ConfirmModal from '@/components/common/ConfirmModal';
import Skeleton from '@/components/common/Skeleton';
import { LogisticsPageHeader } from '@/components/logistics/LogisticsPageShell';
import DeliveryMap from '@/components/delivery/DeliveryMap';
import { DeliverySection, DeliveryStatus, Notice } from '@/components/delivery/DeliveryUI';
import { useDelivery } from '@/components/delivery/DeliveryModel';
import { useDeliveryPackage } from '@/hooks/delivery/useDeliveryPackage';
import { ROUTES } from '@/router/routes';
import { isDeliveryOverdue } from '@/utils/delivery/deliveryDeadline';

function Row({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="grid grid-cols-[130px_1fr] gap-3 border-t border-store-line/70 px-6 py-3 text-sm">
            <dt className="font-semibold text-store-muted">{label}</dt>
            <dd className="m-0 break-words">{children}</dd>
        </div>
    );
}

export default function DeliveryPackagePage() {
    const { tripId } = useParams();
    const { language } = useDelivery();
    const vi = language === 'vi';
    const { parcel, error, confirming, setConfirming, acting, confirmAction } = useDeliveryPackage(tripId);
    const delivered = !!parcel?.deliveredAt;
    const late = parcel ? isDeliveryOverdue(parcel) : false;
    const state = !parcel ? null : parcel.cancelled ? 'cancelled' : delivered ? 'delivered' : late ? 'overdue' : 'inDelivery';

    return (
        <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-6 text-black">
            <Link to={delivered ? ROUTES.DELIVERY_HISTORY : ROUTES.DELIVERY_TRIPS}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-black no-underline hover:underline">
                <ArrowLeft size={14} aria-hidden="true" /> {vi ? 'Quay lại' : 'Back'}
            </Link>
            <LogisticsPageHeader
                number="01"
                label={vi ? 'Chi tiết package' : 'Package detail'}
                title={parcel?.packageName ?? (vi ? 'Chi tiết package' : 'Package detail')}
                description={parcel?.customerName ? `${vi ? 'Khách đặt' : 'Ordered by'}: ${parcel.customerName}` : undefined}
            >
                {state && <DeliveryStatus state={state} vi={vi} />}
            </LogisticsPageHeader>

            {error && <Notice tone="error">{error}</Notice>}
            {late && !delivered && <Notice tone="error">{vi ? 'Đã quá ngày giao hơn 24 giờ.' : 'More than 24 hours past the delivery date.'}</Notice>}

            {!parcel && !error && (
                <div aria-busy="true" className="grid gap-6 lg:grid-cols-[minmax(300px,1fr)_2fr]">
                    <Skeleton className="h-[360px] w-full" />
                    <Skeleton className="h-[460px] w-full" />
                </div>
            )}

            {parcel && (
                <div className="grid gap-6 lg:grid-cols-[minmax(300px,1fr)_2fr]">
                    <DeliverySection title={vi ? 'Thông tin giao hàng' : 'Delivery info'}>
                        <dl className="m-0">
                            <Row label={vi ? 'Mã đơn hàng' : 'Order number'}>{displayReference(parcel.orderNumber, 'ORD')}</Row>
                            <Row label={vi ? 'Mã kiện' : 'Package number'}>{displayReference(parcel.packageNumber, 'PKG')}</Row>
                            <Row label={vi ? 'Người nhận' : 'Recipient'}><strong>{parcel.recipientName || '—'}</strong></Row>
                            <Row label={vi ? 'Số điện thoại' : 'Phone'}>
                                {parcel.recipientPhone ? <a className="text-store-green" href={`tel:${parcel.recipientPhone}`}>{parcel.recipientPhone}</a> : '—'}
                            </Row>
                            <Row label={vi ? 'Địa chỉ' : 'Address'}>{parcel.address}</Row>
                            <Row label={vi ? 'Ngày giao' : 'Delivery date'}>{parcel.deliveryDate}</Row>
                            <Row label={vi ? 'Ghi chú' : 'Note'}>{parcel.note || (vi ? 'Không có' : 'None')}</Row>
                        </dl>
                        <div className="border-t border-store-line/70 px-6 py-4">
                            {delivered ? (
                                <p className="m-0 text-sm font-semibold text-store-green">{vi ? 'Đã giao xong package này.' : 'This package has been delivered.'}</p>
                            ) : (
                                <Button type="button" variant="primary" size="lg" className="w-full justify-center" disabled={acting || parcel.cancelled} onClick={() => setConfirming(true)}>
                                    {vi ? 'Xác nhận đã giao' : 'Confirm delivered'}
                                </Button>
                            )}
                        </div>
                    </DeliverySection>
                    <DeliveryMap latitude={parcel.latitude} longitude={parcel.longitude} city={parcel.city} packageId={parcel.packageId} />
                </div>
            )}
            <ConfirmModal
                open={confirming}
                title={vi ? 'Xác nhận đã giao?' : 'Confirm delivery?'}
                message={vi
                    ? `Xác nhận "${parcel?.packageName ?? ''}" đã được giao cho khách.`
                    : `Confirm "${parcel?.packageName ?? ''}" was handed to the customer.`}
                confirmLabel={acting ? (vi ? 'Đang xử lý...' : 'Processing...') : (vi ? 'Đã giao' : 'Delivered')}
                cancelLabel={vi ? 'Quay lại' : 'Back'}
                busy={acting}
                onConfirm={() => void confirmAction()}
                onCancel={() => !acting && setConfirming(false)}
            />
        </div>
    );
}
