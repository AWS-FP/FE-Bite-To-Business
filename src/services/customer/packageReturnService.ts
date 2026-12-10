import { http } from '@/services/axiosClient';
import type { PackageReturnRequest } from '@/types/customer/packageReturn';

/** Khách yêu cầu trả package đã giao (trong 24 giờ sau khi giao). */
export async function requestPackageReturn(orderId: string, packageId: string, request: PackageReturnRequest) {
    await http.post(
        `/api/customer/orders/${encodeURIComponent(orderId)}/packages/${encodeURIComponent(packageId)}/return`,
        request,
    );
}
