import ListSkeleton from '@/components/common/ListSkeleton';
import { AlertTriangle, CalendarDays, CheckCircle2, ClipboardList, MapPin, Package, Phone, RefreshCw, StickyNote, Truck, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { routePaths } from '@/router/routes';
import Pagination from '@/components/common/Pagination';
import ConfirmModal from '@/components/common/ConfirmModal';
import { EmptyState, InfoLine, PanelHeading, SectionHeading, StatusBadge } from '@/components/shipper/DeliveryUI';
import { useDelivery } from '@/components/shipper/DeliveryModel';
import { groupPackages, useDeliveryBoard } from '@/hooks/shipper/useDeliveryBoard';
import { isDeliveryOverdue } from '@/utils/shipper/deliveryDeadline';

function formatDate(value: string, vi: boolean) {
    const [y, m, d] = value.split('-').map(Number);
    if (!y || !m || !d) return value;
    return new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-GB', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })
        .format(new Date(y, m - 1, d));
}

export default function CurrentTripPage() {
    const { language } = useDelivery();
    const vi = language === 'vi';
    const {
        ready, mine, readyPage, minePage, loading, claiming, error, notice,
        pendingAction, setPendingAction, acting, confirmAction,
        refresh, receive, changeReadyPage, changeMinePage,
    } = useDeliveryBoard();
    const myPackages = mine?.content ?? [];
    const overdue = myPackages.filter((parcel) => isDeliveryOverdue(parcel)).length;
    const readyPackages = ready?.content.reduce((sum, order) => sum + order.packages.length, 0) ?? 0;
    const stopOffset = minePage * (mine?.size ?? 0);
    const orderedPackages = groupPackages(myPackages).flat();

    return (
        <div className="text-store-ink">
            <SectionHeading
                number="01"
                eyebrow={vi ? 'QUẢN LÝ GIAO NHẬN' : 'DELIVERY MANAGEMENT'}
                title={vi ? 'Đơn hàng giao nhận' : 'Delivery orders'}
                description={vi ? 'Nhận package từ các đơn đã thanh toán và xác nhận khi giao xong.' : 'Claim packages from paid orders and confirm once delivered.'}
                action={
                    <button type="button" className="dl-btn" disabled={loading || !!claiming} onClick={refresh}>
                        <RefreshCw size={15} /> {vi ? 'Làm mới' : 'Refresh'}
                    </button>
                }
            />
            {error && <p role="alert" className="dl-alert dl-alert--error"><AlertTriangle size={16} />{error}</p>}
            {notice && <p role="status" className="dl-alert dl-alert--success"><CheckCircle2 size={16} />{notice}</p>}

            <div className="dl-stats dl-stats--3 dl-stats--compact">
                <div className="dl-stat">
                    <div className="dl-stat-head"><b>{vi ? 'Package đang giao' : 'In delivery'}</b><span className="dl-stat-icon dl-stat-icon--yellow"><Truck size={15} /></span></div>
                    <div className="dl-stat-value">{mine?.totalElements ?? '–'}</div>
                    <p>{vi ? 'Bạn đã nhận, chưa xác nhận giao' : 'Claimed by you, not yet delivered'}</p>
                </div>
                <div className="dl-stat">
                    <div className="dl-stat-head"><b>{vi ? 'Đơn sẵn sàng giao' : 'Ready orders'}</b><span className="dl-stat-icon dl-stat-icon--green"><ClipboardList size={15} /></span></div>
                    <div className="dl-stat-value">{ready?.totalElements ?? '–'}<span>{ready ? `${readyPackages} package` : ''}</span></div>
                    <p>{vi ? 'Đang chờ nhân viên nhận' : 'Waiting for a courier'}</p>
                </div>
                <div className={`dl-stat${overdue > 0 ? ' dl-stat--alert' : ''}`}>
                    <div className="dl-stat-head"><b>{vi ? 'Trễ hạn' : 'Overdue'}</b><span className="dl-stat-icon dl-stat-icon--pink"><AlertTriangle size={15} /></span></div>
                    <div className="dl-stat-value">{mine ? overdue : '–'}</div>
                    <p>{vi ? 'Quá ngày giao hơn 24 giờ' : 'More than 24h past delivery date'}</p>
                </div>
            </div>

            <div className="dl-board">
                <section className="dl-panel">
                    <PanelHeading
                        icon={<Truck size={19} />}
                        title={vi ? 'Package của tôi' : 'My packages'}
                        description={vi ? 'Các package bạn đang giao, nhóm theo đơn.' : 'Packages you are delivering, grouped by order.'}
                        tag={mine ? `${mine.totalElements}` : undefined}
                    />
                    <div className="dl-panel-body">
                        {loading && !mine && <ListSkeleton lines={4} className="space-y-4" rowClassName="flex items-start justify-between gap-3 border border-store-line p-4" />}
                        {!loading && myPackages.length === 0 && (
                            <EmptyState icon={<Package size={19} />} title={vi ? 'Bạn chưa nhận package nào' : 'No packages yet'}
                                description={vi ? 'Chọn “Nhận package” ở danh sách đơn sẵn sàng giao.' : 'Pick one from the ready orders list.'} />
                        )}
                        {orderedPackages.map((parcel, index) => {
                            const stop = stopOffset + index + 1;
                            const late = isDeliveryOverdue(parcel);
                            return (
                                <article key={parcel.packageId} className={`dl-card${late ? ' dl-card--overdue' : ''}`}>
                                    <div className="dl-card-head">
                                        <span className="dl-stop-number">{stop}</span>
                                        <div className="dl-card-title">
                                            <p className="dl-kicker">{vi ? 'Đơn' : 'Order'} {parcel.orderNumber}{parcel.customerName ? ` · ${parcel.customerName}` : ''}</p>
                                            <h3>{parcel.packageName}<small>{parcel.packageNumber}</small></h3>
                                        </div>
                                        <div className="dl-badges">
                                            {late ? <StatusBadge tone="danger">{vi ? 'Trễ hạn' : 'Overdue'}</StatusBadge>
                                                : <StatusBadge tone="warning">{vi ? 'Đang giao' : 'In delivery'}</StatusBadge>}
                                        </div>
                                    </div>
                                    <div className="dl-card-body">
                                        <InfoLine icon={<MapPin size={15} />}>{parcel.address}</InfoLine>
                                        <div className="dl-info-grid">
                                            <InfoLine icon={<User size={15} />}><strong>{parcel.recipientName || (vi ? 'Chưa có tên' : 'No name')}</strong></InfoLine>
                                            <InfoLine icon={<Phone size={15} />}>
                                                {parcel.recipientPhone ? <a href={`tel:${parcel.recipientPhone}`}>{parcel.recipientPhone}</a> : (vi ? 'Chưa có số điện thoại' : 'No phone')}
                                            </InfoLine>
                                            <InfoLine icon={<CalendarDays size={15} />}>{formatDate(parcel.deliveryDate, vi)}</InfoLine>
                                        </div>
                                        {parcel.note && <InfoLine icon={<StickyNote size={15} />} muted>{parcel.note}</InfoLine>}
                                    </div>
                                    <div className="dl-card-foot">
                                        <Link className="dl-btn" to={routePaths.deliveryTripDetail(parcel.packageId)}><MapPin size={14} />{vi ? 'Xem bản đồ' : 'View map'}</Link>
                                        <button type="button" className="dl-btn dl-btn--primary" disabled={acting || loading} onClick={() => setPendingAction({ parcel })}>
                                            <CheckCircle2 size={14} />{vi ? 'Đã giao' : 'Delivered'}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                        {mine && <Pagination page={minePage} totalPages={mine.totalPages} loading={loading} onPageChange={changeMinePage} />}
                    </div>
                </section>

                <section className="dl-panel">
                    <PanelHeading
                        icon={<Package size={19} />}
                        tone="green"
                        title={vi ? 'Đơn sẵn sàng giao' : 'Ready to deliver'}
                        description={vi ? 'Package được nhóm theo đơn hàng của khách.' : 'Packages grouped by customer order.'}
                        tag={ready ? `${ready.totalElements} ${vi ? 'đơn' : 'orders'}` : undefined}
                    />
                    <div className="dl-panel-body">
                        {loading && !ready && <ListSkeleton lines={3} className="space-y-4" rowClassName="flex items-start justify-between gap-3 border border-store-line p-4" />}
                        {!loading && ready?.content.length === 0 && (
                            <EmptyState icon={<ClipboardList size={19} />} title={vi ? 'Chưa có package sẵn sàng' : 'Nothing ready yet'}
                                description={vi ? 'Bấm “Làm mới” để kiểm tra lại sau.' : 'Refresh to check again later.'} />
                        )}
                        {ready?.content.map((order) => (
                            <article key={order.orderId} className="dl-order">
                                <div className="dl-order-head">
                                    <div>
                                        <span className="dl-kicker">{vi ? 'Đơn' : 'Order'} {order.orderNumber}</span>
                                        <strong>{order.customerName}</strong>
                                    </div>
                                    <StatusBadge tone="neutral">{order.packages.length} package</StatusBadge>
                                </div>
                                {order.packages.map((parcel) => (
                                    <div key={parcel.id} className="dl-order-row">
                                        <div className="min-w-0">
                                            <h4>{parcel.name}</h4>
                                            <InfoLine icon={<MapPin size={13} />} muted>{parcel.address}</InfoLine>
                                            <InfoLine icon={<CalendarDays size={13} />} muted>{formatDate(parcel.deliveryDate, vi)}</InfoLine>
                                        </div>
                                        <button type="button" className="dl-btn dl-btn--green" disabled={!!claiming || loading} onClick={() => void receive(parcel.id)}>
                                            <Truck size={14} />{claiming === parcel.id ? (vi ? 'Đang nhận...' : 'Claiming...') : (vi ? 'Nhận package' : 'Claim')}
                                        </button>
                                    </div>
                                ))}
                            </article>
                        ))}
                        {ready && <Pagination page={readyPage} totalPages={ready.totalPages} loading={loading} onPageChange={changeReadyPage} />}
                    </div>
                </section>
            </div>

            <ConfirmModal
                open={pendingAction !== null}
                title={vi ? 'Xác nhận đã giao?' : 'Confirm delivery?'}
                message={vi
                    ? `Xác nhận "${pendingAction?.parcel.packageName ?? ''}" đã được giao cho khách. Giao xong mọi package thì đơn hàng hoàn thành.`
                    : `Confirm "${pendingAction?.parcel.packageName ?? ''}" was handed to the customer. The order completes when every package is delivered.`}
                confirmLabel={acting ? (vi ? 'Đang xử lý...' : 'Processing...') : (vi ? 'Đã giao' : 'Delivered')}
                cancelLabel={vi ? 'Quay lại' : 'Back'}
                busy={acting}
                onConfirm={() => void confirmAction()}
                onCancel={() => !acting && setPendingAction(null)}
            />
        </div>
    );
}
