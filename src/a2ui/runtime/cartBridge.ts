import { useCartStore } from '@/store/customer/cartStore';
import type { A2uiProduct } from '../catalog/productTypes';

/**
 * Thêm một sản phẩm (dữ liệu BE vừa gửi trong data model A2UI) vào giỏ hàng phía trình duyệt.
 * Giỏ tự đưa số lượng về lưới MOQ/bước và chặn vượt tồn; BE kiểm tra lại giá/tồn khi lập báo giá.
 *
 * @returns null nếu đã thêm; ngược lại lý do không thêm được ('no_price' hoặc giới hạn tồn của giỏ)
 */
export function addProductToCart(product: A2uiProduct, quantity?: number) {
    if (product.listPrice == null) return { reason: 'no_price' as const };
    const price =
        product.saleActive && product.salePrice != null ? product.salePrice : product.listPrice;
    const limit = useCartStore.getState().addItem(
        {
            id: product.productId,
            name: product.name,
            spec: product.spec ?? product.unitCode,
            unitPrice: price,
            imageUrl: product.imageUrl ?? undefined,
            minOrderQuantity: product.minOrderQuantity,
            quantityStep: product.quantityStep,
            maxQuantity: product.availableQuantity ?? null,
        },
        quantity && quantity > 0 ? quantity : product.minOrderQuantity,
    );
    return limit ? { reason: 'stock' as const, limit } : null;
}
