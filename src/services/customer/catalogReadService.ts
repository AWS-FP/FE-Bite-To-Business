import { publicHttp } from '@/services/axiosClient';
import type { ApiResponse } from '@/types/api';
import type {
    CatalogBrand,
    CatalogProductPage,
    CatalogProduct,
    CatalogSuggestion,
} from '@/types/customer/catalog';
export async function getCatalogBrands(signal?: AbortSignal): Promise<CatalogBrand[]> {
    const response = await publicHttp.get<ApiResponse<CatalogBrand[]>>('/api/catalog/brands', {
        signal,
    });
    return response.data.data;
}
export async function getCatalogProducts(options: {
    page: number;
    size: number;
    q?: string;
    categoryId?: string;
    brandId?: string;
    /** relevance | name_asc | name_desc | newest | oldest (BE ProductController). */
    sort?: 'relevance' | 'name_asc' | 'name_desc' | 'newest' | 'oldest';
    signal?: AbortSignal;
}): Promise<CatalogProductPage> {
    const { signal, ...params } = options;
    const response = await publicHttp.get<ApiResponse<CatalogProductPage>>(
        '/api/catalog/products',
        {
            signal,
            params,
        },
    );
    return response.data.data;
}

export async function getCatalogSuggestions(q: string, signal: AbortSignal) {
    const response = await publicHttp.get<ApiResponse<CatalogSuggestion[]>>(
        '/api/catalog/products/suggestions',
        { params: { q }, signal },
    );
    return response.data.data;
}

export async function getRelatedProducts(id: string, signal: AbortSignal) {
    const response = await publicHttp.get<ApiResponse<CatalogProduct[]>>(
        `/api/catalog/products/${encodeURIComponent(id)}/related`,
        { signal },
    );
    return response.data.data;
}
