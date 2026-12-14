import { http } from '@/services/axiosClient';
import type { PackageReturnRequest, RefundAccountRequest } from '@/types/customer/packageReturn';

/** Khách yêu cầu trả package đã giao (trong 24 giờ sau khi giao). */
export async function requestPackageReturn(orderId: string, packageId: string, request: PackageReturnRequest) {
    await http.post(
        `/api/customer/orders/${encodeURIComponent(orderId)}/packages/${encodeURIComponent(packageId)}/return`,
        request,
    );
}

/** Kiện quá hạn giao: khách nhập tài khoản nhận tiền hoàn (sửa được khi Admin chưa hoàn). */
export async function saveRefundAccount(orderId: string, packageId: string, request: RefundAccountRequest) {
    await http.put(
        `/api/customer/orders/${encodeURIComponent(orderId)}/packages/${encodeURIComponent(packageId)}/return/refund-account`,
        request,
    );
}
