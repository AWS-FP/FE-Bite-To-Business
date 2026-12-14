import { displayReference } from '@/utils/orderReference';
import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '@/components/common/Button';
import ListSkeleton from '@/components/common/ListSkeleton';
import Pagination from '@/components/common/Pagination';
import { LogisticsPageHeader } from '@/components/logistics/LogisticsPageShell';
import { DeliverySection, DeliveryStatus, EmptyText, Notice } from '@/components/delivery/DeliveryUI';
import { useDelivery } from '@/components/delivery/DeliveryModel';
import { useDeliveryHistory } from '@/hooks/delivery/useDeliveryHistory';
import { routePaths } from '@/router/routes';

function deliveredAt(value: string | null, vi: boolean) {
    const date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-GB', {
        day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(date);
}

const th = 'px-4 py-3 text-left';
const td = 'px-4 py-4 align-top';

export default function DeliveryHistoryPage() {
    const { language } = useDelivery();
    const vi = language === 'vi';
    const { data, page, loading, error, changePage, refresh } = useDeliveryHistory();
    const parcels = data?.content ?? [];

    return (
        <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-6 text-black">
            <LogisticsPageHeader
                number="02"
                label={vi ? 'Quản lý giao nhận' : 'Delivery management'}
                title={vi ? 'Lịch sử chuyến giao' : 'Delivery history'}
                description={vi ? 'Các package bạn đã giao xong, mới nhất ở trên cùng.' : 'Packages you have delivered, newest first.'}
            >
                <Button type="button" variant="outline" size="lg" className="shrink-0" disabled={loading} onClick={refresh}>
                    <RefreshCw size={16} aria-hidden="true" /> {vi ? 'Làm mới' : 'Refresh'}
                </Button>
            </LogisticsPageHeader>

            {error && <Notice tone="error">{error}</Notice>}

            <DeliverySection
                title={vi ? 'Package đã giao' : 'Delivered packages'}
                description={data ? (vi ? `Tổng ${data.totalElements} package` : `${data.totalElements} packages`) : undefined}
            >
                {loading && !data && <div className="p-6"><ListSkeleton lines={4} /></div>}
                {!loading && !error && parcels.length === 0 && (
                    <EmptyText>{vi ? 'Package bạn xác nhận đã giao sẽ hiện ở đây.' : 'Packages you mark as delivered will appear here.'}</EmptyText>
                )}
                {parcels.length > 0 && (
                    <div className="min-w-0 overflow-x-auto">
                        <table className="w-full min-w-[860px] border-collapse text-sm">
                            <thead className="whitespace-nowrap bg-store-cream text-[11px] font-bold uppercase tracking-[0.06em] text-store-green">
                                <tr>
                                    <th scope="col" className={th}>{vi ? 'Giao lúc' : 'Delivered at'}</th>
                                    <th scope="col" className={th}>Package</th>
                                    <th scope="col" className={th}>{vi ? 'Người nhận' : 'Recipient'}</th>
                                    <th scope="col" className={th}>{vi ? 'Địa chỉ' : 'Address'}</th>
                                    <th scope="col" className={th}>{vi ? 'Trạng thái' : 'Status'}</th>
                                    <th scope="col" className={`${th} text-right`}>{vi ? 'Thao tác' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {parcels.map((parcel) => (
                                    <tr key={parcel.packageId} className="border-t border-store-line/70 hover:bg-store-cream/50">
                                        <td className={`${td} whitespace-nowrap`}>{deliveredAt(parcel.deliveredAt, vi)}</td>
                                        <td className={td}>
                                            <p className="m-0 font-semibold">{parcel.packageName}</p>
                                            <span className="font-mono text-xs text-store-green">{displayReference(parcel.packageNumber, 'PKG')}</span>
                                            {parcel.customerName && <p className="m-0 text-xs text-store-muted">{parcel.customerName}</p>}
                                        </td>
                                        <td className={td}>
                                            <p className="m-0">{parcel.recipientName || '—'}</p>
                                            {parcel.recipientPhone && <p className="m-0 text-xs text-store-muted">{parcel.recipientPhone}</p>}
                                        </td>
                                        <td className={`${td} max-w-[300px]`}>{parcel.address}</td>
                                        <td className={td}><DeliveryStatus state={parcel.cancelled ? 'cancelled' : 'delivered'} vi={vi} /></td>
                                        <td className={`${td} text-right`}>
                                            <Link to={routePaths.deliveryTripDetail(parcel.packageId)}
                                                className="inline-flex items-center rounded-[3px] border border-black bg-white px-3 py-2 text-xs font-semibold text-black no-underline hover:bg-store-cream">
                                                {vi ? 'Chi tiết' : 'Details'}
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {data && <Pagination page={page} totalPages={data.totalPages} loading={loading} onPageChange={changePage} />}
            </DeliverySection>
        </div>
    );
}
