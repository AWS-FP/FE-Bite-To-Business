import { http } from '@/services/axiosClient';
import type { ApiResponse } from '@/types/api';
import type { WarehouseProductDetail, WarehouseProductPage, WarehouseProductStatusFilter } from '@/types/logistics/warehouseProduct';

const path = '/api/logistics/products';

export async function getEditableProducts(q: string, page: number, status: WarehouseProductStatusFilter, signal?: AbortSignal) {
    const { data } = await http.get<ApiResponse<WarehouseProductPage>>(path, {
        params: { q, page, size: 15, status }, signal,
    });
    return data.data;
}

export async function getEditableProduct(id: string, signal?: AbortSignal) {
    const { data } = await http.get<ApiResponse<WarehouseProductDetail>>(`${path}/${id}`, { signal });
    return data.data;
}
