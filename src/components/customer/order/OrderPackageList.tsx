import { displayReference } from '@/utils/orderReference';
import StatusBadge from '@/components/common/StatusBadge';
import { RotateCcw } from 'lucide-react';
import type { usePackageReturn } from '@/hooks/customer/usePackageReturn';
import type { CustomerOrderPackage } from '@/types/customer/order';

const STATUS: Record<CustomerOrderPackage['deliveryStatus'], { label: string }> = {
    WAITING: { label: 'Chờ giao' },
    IN_DELIVERY: { label: 'Đang giao' },
    DELIVERED: { label: 'Đã giao' },
    CANCELLED: { label: 'Đã hủy' },
    OVERDUE: { label: 'Quá hạn giao' },
};

const money = (value: number) => `${Number(value).toLocaleString('vi-VN')}đ`;

const RETURN_LABEL = {
    REQUESTED: 'Đã gửi yêu cầu trả hàng, chờ Admin xử lý',
    ACCEPTED: 'Đã chấp nhận trả hàng',
    REJECTED: 'Yêu cầu trả hàng bị từ chối',
} as const;

const inputClass = 'w-full rounded border border-store-ink/30 px-3 py-2 text-sm';

type Props = {
    packages: CustomerOrderPackage[];
    returns: ReturnType<typeof usePackageReturn>;
};

/**
 * Danh sách kiện của đơn: trạng thái giao từng kiện, nút trả hàng trong 24 giờ sau khi giao, và với kiện quá hạn giao
 * thì lời xin lỗi kèm form nhập tài khoản nhận tiền hoàn.
 */
export default function OrderPackageList({ packages, returns: r }: Props) {
    return (
        <section className="rounded-xl border-2 border-store-ink bg-white p-5">
            <h2 className="mt-0 text-xl font-bold">Các kiện giao hàng</h2>
            {r.notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-store-green">{r.notice}</p>}
            {packages.length === 0 && <p className="text-sm">Chưa có kiện giao hàng.</p>}
            {packages.map((pack) => {
                const status = STATUS[pack.deliveryStatus] ?? STATUS.WAITING;
                const formOpen = r.packageId === pack.packageId;
                return (
                    <div key={pack.packageId} className="border-t py-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="m-0 flex flex-wrap items-center gap-2 font-bold">
                                {pack.packageName}
                                <span className="rounded-md bg-surface-green px-2 py-1 font-mono text-xs text-store-green">
                                    {displayReference(pack.packageNumber, 'PKG')}
                                </span>
                            </p>
                            <StatusBadge status={pack.deliveryStatus}>{status.label}</StatusBadge>
                        </div>
                        <p className="my-1">{pack.deliveryAddress}</p>
                        <p className="m-0 text-xs text-store-muted">
                            Ngày giao: {pack.deliveryDate}
                            {pack.recipientName ? ` · ${pack.recipientName}` : ''}
                            {pack.deliveredAt ? ` · Giao lúc ${new Date(pack.deliveredAt).toLocaleString('vi-VN')}` : ''}
                        </p>
                        {pack.returnStatus && pack.returnKind !== 'OVERDUE' && <StatusBadge className="mt-2" status={pack.returnStatus}>{RETURN_LABEL[pack.returnStatus]}</StatusBadge>}
                        {pack.deliveryStatus === 'OVERDUE' && (
                            <div className="mt-2 space-y-1 rounded-lg border border-amber-300 bg-amber-50 p-3">
                                <p className="m-0">
                                    Bite to Business xin lỗi vì kiện này chưa được giao đúng ngày.
                                    {pack.refundAmount != null && <> Bạn được hoàn toàn bộ <strong>{money(pack.refundAmount)}</strong> (gồm phí giao hàng).</>}
                                </p>
                                {pack.refundedAt ? (
                                    <p className="m-0 font-semibold text-store-green">Đã hoàn tiền lúc {new Date(pack.refundedAt).toLocaleString('vi-VN')}.</p>
                                ) : pack.refundAccountNeeded ? (
                                    <p className="m-0 font-semibold">Vui lòng nhập tài khoản ngân hàng để nhận tiền hoàn.</p>
                                ) : (
                                    <p className="m-0">Đã nhận tài khoản của bạn, Admin sẽ chuyển khoản sớm.</p>
                                )}
                                {!pack.refundedAt && !formOpen && (
                                    <button type="button" onClick={() => r.open(pack.packageId, 'refund')} className="mt-1 inline-flex items-center rounded border border-store-ink bg-white px-3 py-1.5 text-xs font-bold hover:bg-store-cream">
                                        {pack.refundAccountNeeded ? 'Nhập tài khoản nhận hoàn tiền' : 'Đổi tài khoản nhận tiền'}
                                    </button>
                                )}
                            </div>
                        )}
                        {pack.returnable && !formOpen && (
                            <button type="button" onClick={() => r.open(pack.packageId)} className="mt-2 inline-flex items-center gap-1.5 rounded border border-store-ink px-3 py-1.5 text-xs font-bold hover:bg-store-cream">
                                <RotateCcw size={14} aria-hidden="true" /> Trả hàng
                            </button>
                        )}
                        {formOpen && (
                            <form
                                className="mt-3 space-y-3 rounded-lg border border-store-ink/20 bg-store-cream/50 p-4"
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    void r.submit();
                                }}
                            >
                                {r.mode === 'refund' ? (
                                    <p className="m-0 text-xs text-store-muted">Admin sẽ chuyển khoản {pack.refundAmount != null ? money(pack.refundAmount) : 'tiền hoàn'} vào tài khoản dưới đây.</p>
                                ) : (
                                    <p className="m-0 text-xs text-store-muted">Chỉ trả được trong 24 giờ sau khi giao. Tiền hàng sẽ được hoàn vào tài khoản dưới đây sau khi Admin chấp nhận.</p>
                                )}
                                {r.mode === 'refund' ? null : pack.packageAmount != null && pack.returnFee != null && pack.refundAmount != null ? (
                                    <div className="rounded border border-store-ink/20 bg-white p-3 text-sm">
                                        <p className="my-1">Tiền hàng của kiện: {Number(pack.packageAmount).toLocaleString('vi-VN')}đ</p>
                                        <p className="my-1">Phí trả hàng (2%): {Number(pack.returnFee).toLocaleString('vi-VN')}đ</p>
                                        <p className="my-1 font-bold">Tiền dự kiến hoàn: {Number(pack.refundAmount).toLocaleString('vi-VN')}đ</p>
                                    </div>
                                ) : <p className="text-red-700">Không thể tính tiền hoàn cho kiện này. Vui lòng liên hệ hỗ trợ.</p>}
                                {r.mode === 'return' && (
                                    <label className="block">
                                        <span className="font-semibold">Lý do trả hàng <span className="text-red-600">*</span></span>
                                        <textarea className={inputClass} rows={3} maxLength={1000} value={r.form.reason} onChange={(e) => r.updateField('reason', e.target.value)} />
                                    </label>
                                )}
                                <label className="block">
                                    <span className="font-semibold">Ngân hàng <span className="text-red-600">*</span></span>
                                    <input className={inputClass} maxLength={100} value={r.form.bank} onChange={(e) => r.updateField('bank', e.target.value)} />
                                </label>
                                <label className="block">
                                    <span className="font-semibold">Số tài khoản <span className="text-red-600">*</span></span>
                                    <input className={inputClass} inputMode="numeric" maxLength={34} value={r.form.accountNumber} onChange={(e) => r.updateField('accountNumber', e.target.value)} />
                                    {r.form.accountNumber && !r.accountValid && <span className="text-xs text-red-700">Số tài khoản chỉ gồm chữ số.</span>}
                                </label>
                                <label className="block">
                                    <span className="font-semibold">Tên chủ tài khoản <span className="text-red-600">*</span></span>
                                    <input className={inputClass} maxLength={200} value={r.form.accountName} onChange={(e) => r.updateField('accountName', e.target.value)} />
                                </label>
                                {r.error && <p role="alert" className="m-0 text-red-700">{r.error}</p>}
                                <div className="flex gap-2">
                                    <button type="button" disabled={r.submitting} onClick={r.close} className="flex-1 rounded border border-store-ink bg-white px-4 py-2 font-semibold">Quay lại</button>
                                    <button type="submit" disabled={!r.formValid || r.submitting || pack.refundAmount == null} className="flex-1 rounded bg-store-green px-4 py-2 font-semibold text-white disabled:opacity-50">
                                        {r.submitting ? 'Đang gửi...' : r.mode === 'refund' ? 'Lưu tài khoản' : 'Gửi yêu cầu trả hàng'}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                );
            })}
        </section>
    );
}
