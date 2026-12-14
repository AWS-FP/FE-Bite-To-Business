import { displayReference } from '@/utils/orderReference';
import { RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '@/components/common/Button';
import ConfirmModal from '@/components/common/ConfirmModal';
import ListSkeleton from '@/components/common/ListSkeleton';
import Pagination from '@/components/common/Pagination';
import { LogisticsPageHeader } from '@/components/logistics/LogisticsPageShell';
import { DeliverySection, DeliveryStatus, EmptyText, Notice } from '@/components/delivery/DeliveryUI';
import { useDelivery } from '@/components/delivery/DeliveryModel';
import { groupPackages, useDeliveryBoard } from '@/hooks/delivery/useDeliveryBoard';
import { routePaths } from '@/router/routes';
import { isDeliveryOverdue } from '@/utils/delivery/deliveryDeadline';

function formatDate(value: string, vi: boolean) {
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return value;
    return new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
        .format(new Date(y, m - 1, d));
}

const th = 'px-4 py-3 text-left';
const td = 'px-4 py-4 align-top';

export default function CurrentTripPage() {
    const { language } = useDelivery();
    const vi = language === 'vi';
    const {
        ready, mine, readyPage, minePage, loading, claiming, error, notice,
        pendingAction, setPendingAction, acting, confirmAction,
        refresh, receive, changeReadyPage, changeMinePage,
    } = useDeliveryBoard();
    const myPackages = groupPackages(mine?.content ?? []).flat();

    return (
        <div className="mx-auto w-full min-w-0 max-w-[1400px] space-y-6 text-black">
            <LogisticsPageHeader
                number="01"
                label={vi ? 'Quản lý giao nhận' : 'Delivery management'}
                title={vi ? 'Đơn hàng giao nhận' : 'Delivery orders'}
                description={vi ? 'Nhận package giao trong hôm nay và xác nhận khi đã giao xong.' : 'Claim today’s packages and confirm once delivered.'}
            >
                <Button type="button" variant="outline" size="lg" className="shrink-0" disabled={loading || !!claiming} onClick={refresh}>
                    <RefreshCw size={16} aria-hidden="true" /> {vi ? 'Làm mới' : 'Refresh'}
                </Button>
            </LogisticsPageHeader>

            {error && <Notice tone="error">{error}</Notice>}
            {notice && <Notice tone="success">{notice}</Notice>}

            <DeliverySection
                title={vi ? 'Package của tôi' : 'My packages'}
                description={vi ? `${mine?.totalElements ?? 0} package đang giao` : `${mine?.totalElements ?? 0} packages in delivery`}
            >
                {loading && !mine && <div className="p-6"><ListSkeleton lines={3} /></div>}
                {!loading && myPackages.length === 0 && (
                    <EmptyText>{vi ? 'Bạn chưa nhận package nào. Chọn “Nhận” ở danh sách bên dưới.' : 'No packages yet. Claim one from the list below.'}</EmptyText>
                )}
                {myPackages.length > 0 && (
                    <div className="min-w-0 overflow-x-auto">
                        <table className="w-full min-w-[860px] border-collapse text-sm">
                            <thead className="whitespace-nowrap bg-store-cream text-[11px] font-bold uppercase tracking-[0.06em] text-store-green">
                                <tr>
                                    <th scope="col" className={th}>Package</th>
                                    <th scope="col" className={th}>{vi ? 'Người nhận' : 'Recipient'}</th>
                                    <th scope="col" className={th}>{vi ? 'Địa chỉ' : 'Address'}</th>
                                    <th scope="col" className={th}>{vi ? 'Ngày giao' : 'Date'}</th>
                                    <th scope="col" className={th}>{vi ? 'Trạng thái' : 'Status'}</th>
                                    <th scope="col" className={`${th} text-right`}>{vi ? 'Thao tác' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {myPackages.map((parcel) => (
                                    <tr key={parcel.packageId} className="border-t border-store-line/70 hover:bg-store-cream/50">
                                        <td className={td}>
                                            <p className="m-0 font-semibold">{parcel.packageName}</p>
                                            <span className="font-mono text-xs text-store-green">{displayReference(parcel.packageNumber, 'PKG')}</span>
                                            {parcel.customerName && <p className="m-0 text-xs text-store-muted">{parcel.customerName}</p>}
                                            {parcel.note && <p className="m-0 mt-1 text-xs text-store-muted">{vi ? 'Ghi chú' : 'Note'}: {parcel.note}</p>}
                                        </td>
                                        <td className={td}>
                                            <p className="m-0">{parcel.recipientName || '—'}</p>
                                            {parcel.recipientPhone && <a className="text-xs text-store-green" href={`tel:${parcel.recipientPhone}`}>{parcel.recipientPhone}</a>}
                                        </td>
                                        <td className={`${td} max-w-[280px]`}>{parcel.address}</td>
                                        <td className={`${td} whitespace-nowrap`}>{formatDate(parcel.deliveryDate, vi)}</td>
                                        <td className={td}><DeliveryStatus state={isDeliveryOverdue(parcel) ? 'overdue' : 'inDelivery'} vi={vi} /></td>
                                        <td className={td}>
                                            <div className="flex justify-end gap-2 whitespace-nowrap">
                                                <Link to={routePaths.deliveryTripDetail(parcel.packageId)}
                                                    className="inline-flex items-center rounded-[3px] border border-black bg-white px-3 py-2 text-xs font-semibold text-black no-underline hover:bg-store-cream">
                                                    {vi ? 'Bản đồ' : 'Map'}
                                                </Link>
                                                <Button type="button" variant="primary" disabled={acting || loading} onClick={() => setPendingAction({ parcel })}>
                                                    {vi ? 'Đã giao' : 'Delivered'}
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {mine && <Pagination page={minePage} totalPages={mine.totalPages} loading={loading} onPageChange={changeMinePage} />}
            </DeliverySection>

            <DeliverySection
                title={vi ? 'Sẵn sàng giao hôm nay' : 'Ready today'}
                description={vi ? 'Package của các đơn đã thanh toán, có ngày giao là hôm nay.' : 'Packages from paid orders due today.'}
            >
                {loading && !ready && <div className="p-6"><ListSkeleton lines={3} /></div>}
                {!loading && ready?.content.length === 0 && (
                    <EmptyText>{vi ? 'Chưa có package nào cần giao hôm nay.' : 'Nothing to deliver today.'}</EmptyText>
                )}
                {ready && ready.content.length > 0 && (
                    <div className="min-w-0 overflow-x-auto">
                        <table className="w-full min-w-[760px] border-collapse text-sm">
                            <thead className="whitespace-nowrap bg-store-cream text-[11px] font-bold uppercase tracking-[0.06em] text-store-green">
                                <tr>
                                    <th scope="col" className={th}>{vi ? 'Khách hàng' : 'Customer'}</th>
                                    <th scope="col" className={th}>Package</th>
                                    <th scope="col" className={th}>{vi ? 'Địa chỉ' : 'Address'}</th>
                                    <th scope="col" className={`${th} text-right`}>{vi ? 'Thao tác' : 'Actions'}</th>
                                </tr>
                            </thead>
                            <tbody>
                                {ready.content.flatMap((order) => order.packages.map((parcel, index) => (
                                    <tr key={parcel.id} className={`${index === 0 ? 'border-t border-store-line/70' : ''} hover:bg-store-cream/50`}>
                                        <td className={`${td} font-semibold`}>{index === 0 ? order.customerName : ''}</td>
                                        <td className={td}>
                                            <p className="m-0 font-semibold">{parcel.name}</p>
                                            <span className="font-mono text-xs text-store-green">{displayReference(parcel.number, 'PKG')}</span>
                                        </td>
                                        <td className={`${td} max-w-[320px]`}>{parcel.address}</td>
                                        <td className={`${td} text-right`}>
                                            <Button type="button" variant="primary" disabled={!!claiming || loading} onClick={() => void receive(parcel.id)}>
                                                {claiming === parcel.id ? (vi ? 'Đang nhận...' : 'Claiming...') : (vi ? 'Nhận' : 'Claim')}
                                            </Button>
                                        </td>
                                    </tr>
                                )))}
                            </tbody>
                        </table>
                    </div>
                )}
                {ready && <Pagination page={readyPage} totalPages={ready.totalPages} loading={loading} onPageChange={changeReadyPage} />}
            </DeliverySection>

            <ConfirmModal
                open={pendingAction !== null}
                title={vi ? 'Xác nhận đã giao?' : 'Confirm delivery?'}
                message={vi
                    ? `Xác nhận "${pendingAction?.parcel.packageName ?? ''}" đã được giao cho khách.`
                    : `Confirm "${pendingAction?.parcel.packageName ?? ''}" was handed to the customer.`}
                confirmLabel={acting ? (vi ? 'Đang xử lý...' : 'Processing...') : (vi ? 'Đã giao' : 'Delivered')}
                cancelLabel={vi ? 'Quay lại' : 'Back'}
                busy={acting}
                onConfirm={() => void confirmAction()}
                onCancel={() => !acting && setPendingAction(null)}
            />
        </div>
    );
}
