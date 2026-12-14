import type { A2uiProduct } from './productTypes';

// Quantities are decimal selling units. Remove binary rounding noise before checking steps.
const rounded = (value: number) => Number(value.toFixed(8));

export function stockLimits(product: A2uiProduct) {
    const { minOrderQuantity: min, quantityStep: step, availableQuantity: stock } = product;
    if (
        !(min > 0 && step > 0) ||
        !Number.isFinite(min + step) ||
        stock == null ||
        !Number.isFinite(stock)
    )
        return null;
    const steps = Math.floor(rounded((stock - min) / step));
    const max = product.inventoryAvailable && steps >= 0 ? rounded(min + steps * step) : 0;
    return { min, step, max };
}

// Match the product detail preview. The server confirms all discounts at quote time.
export function planPurchase(product: A2uiProduct, quantity: number) {
    const limits = stockLimits(product);
    if (!limits) return { error: 'unknown' } as const;
    const { min, max, step } = limits;
    if (max < min) return { error: 'short' } as const;
    if (!Number.isFinite(quantity) || quantity < min) return { error: 'minimum' } as const;
    if (quantity > max) return { error: 'maximum' } as const;
    if (!Number.isInteger(rounded((quantity - min) / step))) return { error: 'increment' } as const;
    if (!product.priceAvailable || product.listPrice == null) return { error: 'price' } as const;
    const tier = product.priceTiers?.find(
        (t) => quantity >= t.minQuantity && (t.maxQuantity == null || quantity <= t.maxQuantity),
    );
    const sale =
        product.saleActive && product.salePrice != null && product.salePrice < product.listPrice;
    const price = sale ? product.salePrice : (tier?.unitPrice ?? product.listPrice);
    if (price == null || !Number.isFinite(price) || price < 0) return { error: 'price' } as const;
    return { price, subtotal: Math.round(price * quantity), sale } as const;
}
