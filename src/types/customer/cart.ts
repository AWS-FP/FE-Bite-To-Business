export interface CartItem {
    id: string
    name: string
    spec: string
    nameVi?: string
    nameEn?: string
    specVi?: string | null
    specEn?: string | null
    unitPrice: number
    quantity: number
    selected?: boolean
    imageUrl?: string
    /** MOQ: the smallest quantity that can be ordered. */
    minOrderQuantity?: number
    /** Quantities go MOQ, MOQ + step, MOQ + 2·step, ... */
    quantityStep?: number
    /** Stock available to sell when last checked; quantities never go above it. */
    maxQuantity?: number | null
}

export interface StockLimit { stock: number; inCart: number }
