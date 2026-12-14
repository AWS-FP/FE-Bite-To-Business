import type { AgentMessage } from '../client/agentClient';
import type { ChatEntry } from './assistantStore';
import type { addProductToCart } from './cartBridge';
import type { A2uiProduct } from '../catalog/productTypes';

export function newConversation() {
    return {
        threadId: crypto.randomUUID(),
        entries: [],
        agentState: {},
        busy: false,
        pendingPage: null,
        pendingRoute: null,
        pageWidgets: {},
    };
}

export function chatHistory(entries: ChatEntry[]): AgentMessage[] {
    return entries
        .filter((entry) => entry.role === 'user' && entry.text && !entry.error)
        .slice(-4)
        .map((entry) => ({ role: 'user', content: entry.text! }));
}

// BE kiểm tra tồn kho. Chỉ giỏ trên trình duyệt biết khách đã thêm bao nhiêu.
export function applyQuickOrder(value: unknown, locale: 'vi' | 'en', add: typeof addProductToCart) {
    const vi = locale === 'vi';
    const { items } = (value ?? {}) as { items?: { product?: A2uiProduct; quantity?: number }[] };
    if (!Array.isArray(items) || !items.length) throw new Error('Empty quick order');
    let added = 0;
    const lines: string[] = [];
    for (const item of items) {
        const product = item?.product;
        const quantity = item?.quantity;
        if (
            !product?.productId ||
            typeof quantity !== 'number' ||
            !Number.isFinite(quantity) ||
            quantity <= 0
        ) {
            lines.push(vi ? 'Bỏ qua dòng sản phẩm không hợp lệ.' : 'Skipped an invalid item.');
            continue;
        }
        const failure = add(product, quantity);
        if (!failure) {
            added++;
            lines.push(vi ? 'Đã thêm vào giỏ: ' + product.name : 'Added to cart: ' + product.name);
        } else if (failure.reason === 'no_price') {
            lines.push(
                product.name +
                    (vi ? ' chưa có giá, chưa thêm vào giỏ.' : ' has no price and was not added.'),
            );
        } else {
            const { inCart, stock } = failure.limit;
            lines.push(
                product.name +
                    (vi
                        ? ' chưa thêm được. Trong giỏ: ' + inCart + ', tồn kho: ' + stock + '.'
                        : ' was not added. In cart: ' + inCart + ', in stock: ' + stock + '.'),
            );
        }
    }
    return { added, message: lines.join('\n') };
}
