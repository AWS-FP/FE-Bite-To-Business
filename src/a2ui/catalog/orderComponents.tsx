import { displayReference } from '@/utils/orderReference';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CommonSchemas } from '@a2ui/web_core/v0_9';
import { createComponentImplementation } from '@a2ui/react/v0_9';
import { ChevronRight, PackageCheck, Truck } from 'lucide-react';
import { formatCurrencyVnd } from '@/constants/customer/homeData';
import { ROUTES } from '@/router/routes';
import OrderReference from '@/components/customer/order/OrderReference';
import { listOf } from './productTypes';

/**
 * Thẻ tình trạng đơn của chính khách (BE ghi /orders từ OrderStatusTool khi khách hỏi đơn hàng).
 * Nhãn trạng thái đã được BE dịch sẵn theo ngôn ngữ; widget chỉ hiển thị và dẫn tới trang chi tiết đơn.
 */
type OrderPackage = {
    packageNumber?: string;
    name?: string;
    deliveryDate?: string;
    delivery?: string;
    deliveredAt?: string;
};
type OrderRow = {
    orderId: string;
    orderNumber?: string;
    status?: string;
    payment?: string;
    totalAmount?: number | string;
    orderedAt?: string;
    packages?: OrderPackage[];
};

export const OrderStatusListApi = {
    name: 'OrderStatusList',
    schema: z.object({
        weight: z.number().optional(),
        accessibility: CommonSchemas.AccessibilityAttributes.optional(),
        items: CommonSchemas.DynamicValue,
        maxItems: z.number().int().min(1).max(5).optional(),
    }),
};

export const OrderStatusList = createComponentImplementation(OrderStatusListApi, ({ props }) => {
    const { i18n } = useTranslation();
    const en = i18n.resolvedLanguage?.startsWith('en');
    const orders = listOf<OrderRow>(props.items)
        .filter(
            (order) => typeof order.orderId === 'string' && /^[0-9a-f-]{36}$/i.test(order.orderId),
        )
        .slice(0, props.maxItems ?? 3);
    if (!orders.length) return null;
    return (
        <ul className="m-0 grid list-none gap-3 p-0">
            {orders.map((order) => (
                <li
                    key={order.orderId}
                    className="min-w-0 rounded-2xl border border-store-line bg-white p-4 text-store-ink"
                >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold">
                                {en ? 'Order' : 'Đơn hàng'}
                                {order.orderNumber && <OrderReference number={order.orderNumber} />}
                            </div>
                            {order.orderedAt && (
                                <p className="m-0 text-[11px] text-store-muted">
                                    {order.orderedAt}
                                </p>
                            )}
                        </div>
                        {order.status && (
                            <span className="shrink-0 rounded-full bg-surface-green px-2.5 py-1 text-[11px] font-bold text-store-green">
                                {order.status}
                            </span>
                        )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-store-muted">{order.payment}</span>
                        {order.totalAmount != null && (
                            <strong className="font-price tabular-nums text-store-green">
                                {formatCurrencyVnd(Number(order.totalAmount))}
                            </strong>
                        )}
                    </div>
                    {!!order.packages?.length && (
                        <ul className="m-0 mt-3 list-none space-y-1.5 border-t border-store-line/70 p-0 pt-3">
                            {order.packages.slice(0, 4).map((pack, index) => (
                                <li
                                    key={pack.packageNumber ?? index}
                                    className="flex min-w-0 items-start gap-2 text-xs"
                                >
                                    {pack.deliveredAt ? (
                                        <PackageCheck
                                            size={14}
                                            className="mt-0.5 shrink-0 text-success"
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <Truck
                                            size={14}
                                            className="mt-0.5 shrink-0 text-store-muted"
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className="min-w-0">
                                        <span className="font-semibold">
                                            {pack.name}
                                            {pack.name && pack.packageNumber && ' · '}
                                            {pack.packageNumber && displayReference(pack.packageNumber, 'PKG')}
                                        </span>
                                        {pack.deliveryDate && (
                                            <span className="text-store-muted">
                                                {' '}
                                                · {en ? 'delivery' : 'giao'} {pack.deliveryDate}
                                            </span>
                                        )}
                                        {pack.delivery && (
                                            <span className="block text-store-muted">
                                                {pack.delivery}
                                            </span>
                                        )}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                    <Link
                        to={ROUTES.ORDER_DETAIL.replace(
                            ':orderId',
                            encodeURIComponent(order.orderId),
                        )}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-store-green no-underline hover:underline"
                    >
                        {en ? 'View order details' : 'Xem chi tiết đơn'}{' '}
                        <ChevronRight size={14} aria-hidden="true" />
                    </Link>
                </li>
            ))}
        </ul>
    );
});
