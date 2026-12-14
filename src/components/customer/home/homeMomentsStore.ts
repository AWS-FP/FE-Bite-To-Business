import { create } from 'zustand';
import { runAgent, type AgentEvent } from '@/a2ui/client/agentClient';
import { applyA2ui } from '@/a2ui/runtime/a2uiRuntime';
import { trackEvent } from '@/a2ui/telemetry/interactionTracker';

/**
 * Dữ liệu các khối nhỏ trên trang chủ (BE mode = moments), dùng chung cho mọi <HomeMoment>.
 *
 * Một lượt gọi cho cả trang: BE gửi dữ liệu + bố cục dựng sẵn của từng khối ngay khi khối đó xong (home_moment),
 * rồi lời dẫn do model viết (moment_captions). Lượt gọi chỉ bắt đầu khi khách cuộn xuống tới gần khối đầu tiên
 * (HomeMoment gọi ensure). Kết quả lưu theo phiên 15 phút để quay lại trang chủ không phải chờ.
 */

export type MomentSlot = 'reorder' | 'forYou' | 'recentlyViewed' | 'favorites';
export type Caption = { title: string; line: string };
type Moment = { slot: MomentSlot; surfaceId: string; fallback: Caption };
type RawMoment = { slot: MomentSlot; fallback: Caption; messages: unknown[] };
type Cached = {
    at: number;
    moments: RawMoment[];
    captions: Partial<Record<MomentSlot, Caption>>;
    done: boolean;
};

type MomentsState = {
    key: string | null;
    status: 'idle' | 'loading' | 'ready' | 'done' | 'error';
    moments: Partial<Record<MomentSlot, Moment>>;
    captions: Partial<Record<MomentSlot, Caption>>;
    dismissed: Partial<Record<MomentSlot, true>>;
    ensure: (key: string, locale: 'vi' | 'en') => void;
    dismiss: (slot: MomentSlot) => void;
};

const CACHE_PREFIX = 'btb.homeMoments:';
const SLOTS_KEY = 'btb.homeMoments.slots';
const CACHE_MS = 15 * 60 * 1000;
const PROMPT = 'Gợi ý trên trang chủ';

let abort: AbortController | null = null;

function readCache(key: string): Cached | null {
    try {
        const raw = sessionStorage.getItem(CACHE_PREFIX + key);
        const cached = raw ? (JSON.parse(raw) as Cached) : null;
        return cached && cached.done && Date.now() - cached.at < CACHE_MS ? cached : null;
    } catch {
        return null;
    }
}

function writeCache(key: string, value: Omit<Cached, 'at'>) {
    try {
        sessionStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ...value, at: Date.now() }));
        sessionStorage.setItem(
            SLOTS_KEY,
            JSON.stringify(value.moments.map((moment) => moment.slot)),
        );
    } catch {
        /* storage đầy/bị chặn: chỉ mất phần lưu tạm */
    }
}

/** Các khối lần trước có hiện: chỉ những khối này giữ chỗ (khung mờ) khi đang tải, khối khác không chiếm chỗ. */
export function expectedSlot(slot: MomentSlot) {
    try {
        return (JSON.parse(sessionStorage.getItem(SLOTS_KEY) ?? '[]') as string[]).includes(slot);
    } catch {
        return false;
    }
}

function applyAll(raw: RawMoment[]) {
    const moments: Partial<Record<MomentSlot, Moment>> = {};
    for (const item of raw) {
        const surfaceId = applyA2ui(item.messages);
        if (surfaceId) moments[item.slot] = { slot: item.slot, surfaceId, fallback: item.fallback };
    }
    return moments;
}

export const useHomeMoments = create<MomentsState>((set, get) => ({
    key: null,
    status: 'idle',
    moments: {},
    captions: {},
    dismissed: {},
    dismiss: (slot) => set((state) => ({ dismissed: { ...state.dismissed, [slot]: true } })),
    ensure: (key, locale) => {
        const current = get();
        if (current.key === key && current.status !== 'idle') return;
        abort?.abort();
        abort = null;
        const dismissed = current.key === key ? current.dismissed : {};
        const cached = readCache(key);
        if (cached) {
            set({
                key,
                dismissed,
                status: 'done',
                moments: applyAll(cached.moments),
                captions: cached.captions,
            });
            return;
        }
        const controller = new AbortController();
        abort = controller;
        set({ key, dismissed, status: 'loading', moments: {}, captions: {} });
        const started = performance.now();
        let raw: RawMoment[] = [];
        let captions: Partial<Record<MomentSlot, Caption>> = {};
        const onEvent = (event: AgentEvent) => {
            if (controller.signal.aborted) return;
            if (event.type === 'RUN_ERROR') throw new Error(event.message);
            if (event.type !== 'CUSTOM') return;
            if (event.name === 'home_moment') {
                // Mỗi khối đến riêng, khối nào có dữ liệu trước hiện trước.
                const item = event.value as RawMoment;
                if (!item || !Array.isArray(item.messages)) return;
                raw = [...raw, item];
                set((state) => ({
                    status: 'ready',
                    moments: { ...state.moments, ...applyAll([item]) },
                }));
                trackEvent('a2ui_render', {
                    value: {
                        ms: Math.round(performance.now() - started),
                        mode: 'moments',
                        slot: item.slot,
                    },
                });
            } else if (event.name === 'moment_captions') {
                captions = (event.value as Partial<Record<MomentSlot, Caption>>) ?? {};
                set({ captions });
            }
        };
        runAgent(
            {
                threadId: crypto.randomUUID(),
                runId: crypto.randomUUID(),
                messages: [{ role: 'user', content: PROMPT }],
                state: { locale },
                mode: 'moments',
            },
            onEvent,
            controller.signal,
        )
            .then(() => {
                if (controller.signal.aborted) return;
                writeCache(key, { moments: raw, captions, done: true });
                set({ status: 'done' });
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                // Đã có dữ liệu mà lời dẫn lỗi: vẫn hiện khối với câu mặc định.
                set((state) => ({ status: Object.keys(state.moments).length ? 'done' : 'error' }));
            });
    },
}));
