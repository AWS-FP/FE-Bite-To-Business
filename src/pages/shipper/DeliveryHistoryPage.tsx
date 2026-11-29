import ListSkeleton from '@/components/common/ListSkeleton';
import { AlertTriangle, CheckCircle2, ClipboardList, MapPin, Phone, RefreshCw, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import Pagination from '@/components/common/Pagination';
import { EmptyState, InfoLine, PanelHeading, SectionHeading, StatusBadge } from '@/components/shipper/DeliveryUI';
import { useDelivery } from '@/components/shipper/DeliveryModel';
import { useDeliveryHistory } from '@/hooks/shipper/useDeliveryHistory';
import { routePaths } from '@/router/routes';

function deliveredParts(value: string | null, vi: boolean) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return null;
    const locale = vi ? 'vi-VN' : 'en-GB';
    return {
        day: new Intl.DateTimeFormat(locale, { day: '2-digit' }).format(date),
        month: new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric' }).format(date),
        time: new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date),
    };
}

export default function DeliveryHistoryPage() {
    const { language } = useDelivery();
    const vi = language === 'vi';
    const { data, page, loading, error, changePage, refresh } = useDeliveryHistory();
    const parcels = data?.content ?? [];

    return (
        <div className="text-store-ink">
            <SectionHeading
                number="02"
                eyebrow={vi ? 'NHẬT KÝ HOÀN TẤT THỰC TẾ' : 'DELIVERY COMPLETION LOG'}
                title={vi ? 'Lịch sử chuyến giao' : 'Delivery history'}
                description={vi ? 'Các package bạn đã giao xong, mới nhất ở trên cùng.' : 'Packages you have delivered, newest first.'}
                action={
                    <button type="button" className="dl-btn" disabled={loading} onClick={refresh}>
                        <RefreshCw size={15} /> {vi ? 'Làm mới' : 'Refresh'}
                    </button>
                }
            />
            {error && <p role="alert" className="dl-alert dl-alert--error"><AlertTriangle size={16} />{error}</p>}

            <section className="dl-panel dl-history-panel-v2">
                <PanelHeading
                    icon={<CheckCircle2 size={19} />}
                    tone="green"
                    title={vi ? 'Package đã giao' : 'Delivered packages'}
                    description={vi ? 'Mỗi dòng gồm khách đặt, package và thời điểm giao.' : 'Each row shows the customer, package and delivery time.'}
                    tag={data ? (vi ? `Tổng ${data.totalElements}` : `${data.totalElements} total`) : undefined}
                />
                <div className="dl-panel-body">
                    {loading && !data && (
                        <ListSkeleton lines={4} className="space-y-3" rowClassName="flex items-start justify-between gap-3 border border-store-line p-4" />
                    )}
                    {!loading && !error && parcels.length === 0 && (
                        <EmptyState icon={<ClipboardList size={19} />} title={vi ? 'Chưa có chuyến giao nào' : 'No deliveries yet'}
                            description={vi ? 'Package bạn xác nhận đã giao sẽ hiện ở đây.' : 'Packages you mark as delivered will appear here.'} />
                    )}
                    {parcels.map((parcel) => {
                        const at = deliveredParts(parcel.deliveredAt, vi);
                        return (
                            <article key={parcel.packageId} className={`dl-history-item${parcel.cancelled ? ' dl-history-item--cancelled' : ''}`}>
                                <div className="dl-history-date" aria-label={vi ? 'Thời điểm giao' : 'Delivered at'}>
                                    {at ? <><b>{at.day}</b><small>{at.month}</small><span>{at.time}</span></> : <small>—</small>}
                                </div>
                                <div className="dl-history-main">
                                    <p className="dl-kicker">{vi ? 'Đơn' : 'Order'} {parcel.orderNumber} · {parcel.packageNumber}</p>
                                    <header>
                                        <h3>{parcel.customerName || (vi ? 'Khách hàng' : 'Customer')}</h3>
                                        {parcel.cancelled
                                            ? <StatusBadge tone="warning">{vi ? 'Đã hủy' : 'Cancelled'}</StatusBadge>
                                            : <StatusBadge>{vi ? 'Đã giao' : 'Delivered'}</StatusBadge>}
                                    </header>
                                    <p className="dl-info"><strong>Package: {parcel.packageName}</strong></p>
                                    <InfoLine icon={<MapPin size={14} />} muted>{parcel.address}</InfoLine>
                                    <div className="dl-info-grid">
                                        <InfoLine icon={<User size={14} />}>{parcel.recipientName || (vi ? 'Chưa có tên' : 'No name')}</InfoLine>
                                        {parcel.recipientPhone && <InfoLine icon={<Phone size={14} />}>{parcel.recipientPhone}</InfoLine>}
                                    </div>
                                </div>
                                <div className="dl-history-actions">
                                    <Link className="dl-btn" to={routePaths.deliveryTripDetail(parcel.packageId)}>
                                        {vi ? 'Xem chi tiết' : 'View details'}
                                    </Link>
                                </div>
                            </article>
                        );
                    })}
                    {data && <Pagination page={page} totalPages={data.totalPages} loading={loading} onPageChange={changePage} />}
                </div>
            </section>
        </div>
    );
}
