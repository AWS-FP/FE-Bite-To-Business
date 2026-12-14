import type { CartItem, StockLimit } from '@/types/customer/cart';
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { cartRules, combined, round, snap, stepFrom } from './cartQuantity'
export { cartRules } from './cartQuantity'


interface CartStoreState {
    items: CartItem[]
    addItem: (item: Omit<CartItem, 'quantity'>, quantity: number) => StockLimit | null
    /**
     * Moves the quantity by `steps` order steps (+1 / -1 from the cart buttons).
     * Going below the MOQ removes the item; going above available stock is ignored.
     */
    updateQuantity: (id: string, steps: number) => void
    /** Sets an exact quantity, snapped onto the MOQ/step grid and capped by stock; 0 or less removes the item. */
    setQuantity: (id: string, quantity: number) => void
    /** Refreshes MOQ/step/stock for a line (from the product pricing API). */
    setItemRules: (
        id: string,
        minOrderQuantity: number,
        quantityStep: number,
        maxQuantity?: number | null,
    ) => void
    clear: () => void
    setSelected: (id: string, selected: boolean) => void
    selectAll: (selected: boolean) => void
    removePurchased: (ids: string[]) => void
}

const guestKey = 'bitetobusiness.guest-cart'

/** Validate the whole addition, including units of this SKU already in the cart. */
export function checkCartStock(item: Pick<CartItem, 'id' | 'minOrderQuantity' | 'quantityStep' | 'maxQuantity'>, quantity: number): StockLimit | null {
    const existing = useCartStore.getState().items.find(line => line.id === item.id)
    const rules = cartRules({ ...existing, ...item, maxQuantity: item.maxQuantity ?? existing?.maxQuantity })
    const inCart = existing?.quantity ?? 0
    if (rules.cap !== null && rules.max !== null && round(inCart + quantity) > rules.cap) {
        return { stock: rules.max, inCart }
    }
    return null
}

export const useCartStore = create<CartStoreState>()(persist((set) => ({
    items: [],
    addItem: (newItem, quantity) => {
        const limit = checkCartStock(newItem, quantity)
        if (limit) return limit
        set((state) => {
            const existing = state.items.find((i) => i.id === newItem.id)
            const item = { ...existing, ...newItem, maxQuantity: newItem.maxQuantity ?? existing?.maxQuantity }
            const rules = cartRules(item)
            if (existing) {
                return {
                    items: state.items.map((i) =>
                        i.id === newItem.id
                            ? { ...item, selected: newItem.selected ?? true, quantity: snap(i.quantity + quantity, rules) }
                            : i
                    ),
                }
            }
            return {
                // Món vừa thêm được chọn sẵn để tổng tạm tính và nút tiếp tục dùng ngay.
                items: [{ ...newItem, selected: newItem.selected ?? true, quantity: snap(quantity, rules) }, ...state.items],
            }
        })
        return null
    },
    updateQuantity: (id, steps) =>
        set((state) => ({
            items: state.items
                .map((item) => {
                    if (item.id !== id || steps === 0) return item
                    const rules = cartRules(item)
                    let quantity = item.quantity
                    for (let i = 0; i < Math.abs(steps) && quantity > 0; i++) {
                        quantity = stepFrom(quantity, rules, Math.sign(steps))
                    }
                    return { ...item, quantity }
                })
                .filter((item) => item.quantity > 0),
        })),
    setQuantity: (id, quantity) =>
        set((state) => ({
            items: state.items
                .map((item) => {
                    if (item.id !== id) return item
                    if (quantity <= 0) return { ...item, quantity: 0 }
                    return { ...item, quantity: snap(quantity, cartRules(item)) }
                })
                .filter((item) => item.quantity > 0),
        })),
    setItemRules: (id, minOrderQuantity, quantityStep, maxQuantity) =>
        set((state) => ({
            items: state.items.map((item) => {
                if (item.id !== id) return item
                const next = {
                    ...item,
                    minOrderQuantity,
                    quantityStep,
                    maxQuantity: maxQuantity === undefined ? item.maxQuantity : maxQuantity,
                }
                return { ...next, quantity: snap(item.quantity, cartRules(next)) }
            }),
        })),
    clear: () => set({ items: [] }),
    setSelected: (id, selected) => set((state) => ({ items: state.items.map((item) => item.id === id ? { ...item, selected } : item) })),
    selectAll: (selected) => set((state) => ({ items: state.items.map((item) => ({ ...item, selected })) })),
    removePurchased: (ids) => set((state) => ({ items: state.items.filter((item) => !ids.includes(item.id)) })),
}), {
    name: guestKey,
    storage: createJSONStorage(() => {
        try {
            return localStorage
        } catch {
            const carts = new Map<string, string>()
            return {
                getItem: (key: string) => carts.get(key) ?? null,
                setItem: (key: string, value: string) => { carts.set(key, value) },
                removeItem: (key: string) => { carts.delete(key) },
            }
        }
    }),
    partialize: (state) => ({ items: state.items }),
    // Re-apply MOQ/step/stock to a saved cart, e.g. a line saved at 100 when only 65 can be sold.
    merge: (persisted, current) => {
        const items = ((persisted as Partial<CartStoreState> | undefined)?.items ?? []).map((item) => ({
            ...item,
            quantity: snap(item.quantity, cartRules(item)),
        }))
        return { ...current, items }
    },
}))

/** Each account has its own browser cart. A guest line already in the account cart adds to its quantity. */
export function switchCartOwner(userId: string | null, mergeGuest = false) {
    const key = userId ? `bitetobusiness.cart.${userId}` : guestKey
    const previous = useCartStore.persist.getOptions().name
    if (previous === key) return
    // Another tab may already have consumed the persisted guest cart.
    if (previous === guestKey && mergeGuest) void useCartStore.persist.rehydrate()
    const guest = previous === guestKey && mergeGuest ? useCartStore.getState().items : []
    useCartStore.persist.setOptions({ name: key })
    // createJSONStorage uses synchronous localStorage here.
    void useCartStore.persist.rehydrate()
    if (guest.length) {
        const merged = new Map(useCartStore.getState().items.map(item => [item.id, item]))
        for (const item of guest) {
            const saved = merged.get(item.id)
            merged.set(item.id, saved ? { ...saved, ...item, quantity: combined(saved, item) } : item)
        }
        useCartStore.setState({ items: [...merged.values()] })
        useCartStore.persist.getOptions().storage?.removeItem(guestKey)
    }
}
