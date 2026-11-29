/** Bảng màu của ProductShowcase: nền, chữ và 3 hình khối trang trí. */
export type Tone = 'forest' | 'sunrise' | 'mint';
export const TONES: Record<
    Tone,
    { panel: string; text: string; shapes: [string, string, string] }
> = {
    forest: {
        panel: 'bg-store-green',
        text: 'text-white',
        shapes: ['bg-store-yellow', 'border-store-coral', 'bg-store-mint/70'],
    },
    sunrise: {
        panel: 'bg-store-coral',
        text: 'text-white',
        shapes: ['bg-store-yellow', 'border-white', 'bg-store-pink'],
    },
    mint: {
        panel: 'bg-store-mint',
        text: 'text-store-green',
        shapes: ['bg-store-yellow', 'border-store-green', 'bg-white/80'],
    },
};
