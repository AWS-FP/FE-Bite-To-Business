import Skeleton from '@/components/common/Skeleton';
import { AlertTriangle, ArrowLeft, CalendarDays, CheckCircle2, MapPin, Package, Phone, StickyNote, User } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import DeliveryMap from '@/components/shipper/DeliveryMap';
import ConfirmModal from '@/components/common/ConfirmModal';
import { PanelHeading, StatusBadge } from '@/components/shipper/DeliveryUI';
import { useDelivery } from '@/components/shipper/DeliveryModel';
import { useDeliveryPackage } from '@/hooks/shipper/useDeliveryPackage';
import { ROUTES } from '@/router/routes';
import { isDeliveryOverdue } from '@/utils/shipper/deliveryDeadline';

function DetailRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
    return <div className="dl-detail-row"><span>{icon}</span><div><p className="dl-kicker">{label}</p><p>{children}</p></div></div>;
}

export default function DeliveryPackagePage() {
    const { tripId } = useParams();
    const { language } = useDelivery();
    const vi = language === 'vi';
    const { parcel, error, confirming, setConfirming, acting, confirmAction } = useDeliveryPackage(tripId);
    const delivered = !!parcel?.deliveredAt;
    const late = parcel ? isDeliveryOverdue(parcel) : false;

    return (
        <div className="text-store-ink">
            <Link className="dl-back" to={delivered ? ROUTES.DELIVERY_HISTORY : ROUTES.DELIVERY_TRIPS}>
                <ArrowLeft size={14} />{vi ? 'Quay lại' : 'Back'}
            </Link>
            <div className="dl-page-heading">
                <div className="dl-page-heading-copy">
                    <div className="dl-section-eyebrow"><span>PKG</span>{parcel ? `${vi ? 'ĐƠN' : 'ORDER'} ${parcel.orderNumber} · ${parcel.packageNumber}` : (vi ? 'CHI TIẾT PACKAGE' : 'PACKAGE DETAIL')}</div>
                    <h1>{parcel?.packageName ?? (vi ? 'Chi tiết package' : 'Package detail')}</h1>
                    {parcel?.customerName && <p>{vi ? 'Khách đặt:' : 'Ordered by:'} <strong>{parcel.customerName}</strong></p>}
                </div>
                {parcel && (
                    <div className="dl-page-heading-actions">
                        {parcel.cancelled ? <StatusBadge tone="warning">{vi ? 'Đã hủy' : 'Cancelled'}</StatusBadge>
                            : delivered ? <StatusBadge>{vi ? 'Đã giao' : 'Delivered'}</StatusBadge>
                                : late ? <StatusBadge tone="danger">{vi ? 'Trễ hạn' : 'Overdue'}</StatusBadge>
                                    : <StatusBadge tone="warning">{vi ? 'Đang giao' : 'In delivery'}</StatusBadge>}
                    </div>
                )}
            </div>
            {error && <p role="alert" className="dl-alert dl-alert--error"><AlertTriangle size={16} />{error}</p>}

            {!parcel && !error && (
                <div aria-busy="true" className="dl-detail-layout">
                    <section className="dl-detail-info space-y-5 p-6">{Array.from({ length: 5 }, (_, i) => <div key={i} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-4 w-4/5" /></div>)}</section>
                    <section className="dl-panel p-4"><Skeleton className="h-6 w-40" /><Skeleton className="mt-4 h-[420px] w-full" /></section>
                </div>
            )}

            {parcel && (
                <div className="dl-detail-layout">
                    <section className="dl-detail-info">
                        <PanelHeading icon={<Package size={19} />} title={vi ? 'Thông tin giao hàng' : 'Delivery info'}
                            description={vi ? 'Kiểm tra kỹ trước khi xác nhận.' : 'Double-check before confirming.'} />
                        {late && (
                            <p role="alert" className="dl-alert dl-alert--error" style={{ margin: 16 }}>
                                <AlertTriangle size={16} />{vi ? 'Đã trễ hạn giao hơn 24 giờ so với ngày giao.' : 'More than 24 hours past the delivery date.'}
                            </p>
                        )}
                        <DetailRow icon={<User size={16} />} label={vi ? 'Người nhận' : 'Recipient'}>
                            <strong>{parcel.recipientName || (vi ? 'Chưa có thông tin' : 'Not provided')}</strong>
                        </DetailRow>
                        <DetailRow icon={<Phone size={16} />} label={vi ? 'Số điện thoại' : 'Phone'}>
                            {parcel.recipientPhone ? <a href={`tel:${parcel.recipientPhone}`}>{parcel.recipientPhone}</a> : (vi ? 'Chưa có số điện thoại' : 'No phone')}
                        </DetailRow>
                        <DetailRow icon={<MapPin size={16} />} label={vi ? 'Địa chỉ giao hàng' : 'Delivery address'}>{parcel.address}</DetailRow>
                        <DetailRow icon={<CalendarDays size={16} />} label={vi ? 'Ngày giao' : 'Delivery date'}>{parcel.deliveryDate}</DetailRow>
                        <DetailRow icon={<StickyNote size={16} />} label={vi ? 'Ghi chú giao hàng' : 'Delivery note'}>{parcel.note || (vi ? 'Không có ghi chú' : 'No note')}</DetailRow>
                        <div className="dl-detail-actions">
                            {delivered ? (
                                <p className="dl-done"><CheckCircle2 size={16} />{vi ? 'Đã giao xong package này.' : 'This package has been delivered.'}</p>
                            ) : (
                                <button type="button" className="dl-btn dl-btn--primary" disabled={acting || parcel.cancelled} onClick={() => setConfirming(true)}>
                                    <CheckCircle2 size={15} />{vi ? 'Xác nhận đã giao' : 'Confirm delivered'}
                                </button>
                            )}
                        </div>
                    </section>
                    <DeliveryMap latitude={parcel.latitude} longitude={parcel.longitude} city={parcel.city} packageId={parcel.packageId} />
                </div>
            )}
            <ConfirmModal
                open={confirming}
                title={vi ? 'Xác nhận đã giao?' : 'Confirm delivery?'}
                message={vi
                    ? `Xác nhận "${parcel?.packageName ?? ''}" đã được giao cho khách. Giao xong mọi package thì đơn hàng hoàn thành.`
                    : `Confirm "${parcel?.packageName ?? ''}" was handed to the customer. The order completes when every package is delivered.`}
                confirmLabel={acting ? (vi ? 'Đang xử lý...' : 'Processing...') : (vi ? 'Đã giao' : 'Delivered')}
                cancelLabel={vi ? 'Quay lại' : 'Back'}
                busy={acting}
                onConfirm={() => void confirmAction()}
                onCancel={() => !acting && setConfirming(false)}
            />
        </div>
    );
}
