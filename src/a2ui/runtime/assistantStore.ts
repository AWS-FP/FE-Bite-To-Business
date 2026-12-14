/**
 * Store khung chat trợ lý (chế độ chat): lịch sử hội thoại, gọi /api/ai/agent, áp surface A2UI trả về.
 * Lưu ở sessionStorage để tải lại trang vẫn dựng lại được các khối giao diện cũ (last valid surface).
 * Ngắn hạn: STATE_SNAPSHOT (kiểu hiển thị, từ khóa, sort) được gửi lại ở lượt sau qua `state`.
 */
import { create } from 'zustand';
import { useAuthStore } from '@/store/admin/authStore';
import { createJSONStorage, persist } from 'zustand/middleware';
import { applyA2ui, disposeSurface } from './a2uiRuntime';
import { addProductToCart } from './cartBridge';
import { newConversation, chatHistory, applyQuickOrder } from './chatSession';
import { AgentHttpError, runAgent, type AgentEvent, type AgentState } from '../client/agentClient';
import { trackEvent } from '../telemetry/interactionTracker';
import { safeAssistantText } from './assistantText';

export type ChatEntry = {
    id: string;
    role: 'user' | 'assistant' | 'system';
    text?: string;
    /** Surface A2UI của lượt này; message gốc được giữ để dựng lại sau khi tải lại trang. */
    surfaceId?: string;
    a2ui?: unknown[];
    error?: boolean;
};

/** Khối A2UI trợ lý đặt vào một vị trí có sẵn trên trang thường (vd. 'cart' trên trang giỏ hàng). */
export type PageWidget = { surfaceId: string; a2ui: unknown[]; at: number };

type AssistantState = {
    owner: string | null;
    threadId: string;
    entries: ChatEntry[];
    agentState: AgentState;
    busy: boolean;
    open: boolean;
    pendingPage: { prompt: string; subject?: string; view?: 'table' } | null;
    /** Trang thường cần mở sau lượt trả lời (vd. 'cart' sau khi đặt nhanh). */
    pendingRoute: 'cart' | null;
    /** Khối trợ lý gắn vào trang thường, theo tên vị trí. */
    pageWidgets: Record<string, PageWidget>;
    dismissWidget: (slot: string) => void;
    setOpen: (open: boolean) => void;
    send: (text: string, locale: 'vi' | 'en') => Promise<void>;
    /** Ghi chú cục bộ (vd. đã thêm vào giỏ) — không gửi cho model như lời trợ lý. */
    note: (text: string) => void;
    reset: () => void;
};

const newId = () => crypto.randomUUID();
let activeRequest: AbortController | undefined;

function errorMessage(error: unknown, locale: 'vi' | 'en') {
    const vi = locale === 'vi';
    if (!(error instanceof AgentHttpError))
        return vi
            ? 'Phản hồi bị gián đoạn. Hãy kiểm tra kết nối.'
            : 'Response interrupted. Check your connection.';
    switch (error.status) {
        case 400:
            return vi
                ? 'Nội dung hoặc trạng thái chat không hợp lệ. Hãy thử tạo cuộc trò chuyện mới.'
                : 'Invalid chat request. Try starting a new conversation.';
        case 401:
            return vi
                ? 'Phiên đăng nhập có thể đã hết hạn. Hãy đăng nhập lại.'
                : 'Please sign in again.';
        case 403:
            return vi
                ? 'Trợ lý mua hàng chỉ dành cho khách hàng.'
                : 'Only customers can use the shopping assistant.';
        case 429:
            if (error.code === 'AI_RATE_LIMIT_EXCEEDED')
                return vi
                    ? 'Bạn đã hết lượt hỏi AI trong giờ này. Vui lòng thử lại sau.'
                    : 'Hourly AI limit reached. Please try again later.';
            return vi
                ? 'Trợ lý đang bận. Vui lòng thử lại sau.'
                : 'The assistant is busy. Please try again later.';
        default:
            return (
                (vi ? 'Trợ lý chưa thể phản hồi' : 'Assistant unavailable') +
                ' (' +
                error.status +
                ').'
            );
    }
}

function readWidget(data: unknown) {
    const { slot, messages } = (data ?? {}) as { slot?: unknown; messages?: unknown };
    if (typeof slot !== 'string' || !/^[a-z]{1,20}$/.test(slot) || !Array.isArray(messages)) return;
    const surfaceId = applyA2ui(messages);
    if (surfaceId) return { slot, widget: { surfaceId, a2ui: messages, at: Date.now() } };
}

function readPage(data: unknown): AssistantState['pendingPage'] {
    const { prompt, subject, view } = (data ?? {}) as {
        prompt?: unknown;
        subject?: unknown;
        view?: unknown;
    };
    if (typeof prompt !== 'string' || !prompt.trim()) return null;
    return {
        prompt,
        subject: typeof subject === 'string' ? subject : undefined,
        view: view === 'table' ? 'table' : undefined,
    };
}
/** Trang đang mở khi khách gửi câu hỏi: trợ lý dùng để hiểu "món này" và gắn khối gợi ý lên đúng trang. */
function currentPage(): Pick<AgentState, 'currentPage' | 'currentProductId'> {
    const path = typeof window === 'undefined' ? '' : window.location.pathname;
    const product = /^\/products\/([0-9a-f-]{36})\/?$/i.exec(path);
    if (product) return { currentPage: 'product', currentProductId: product[1] };
    if (/^\/quotes\/?$/.test(path)) return { currentPage: 'cart' };
    if (/^\/orders\/?$/.test(path)) return { currentPage: 'orders' };
    return { currentPage: 'other' };
}

export const useAssistantStore = create<AssistantState>()(
    persist(
        (set, get) => ({
            owner: null,
            ...newConversation(),
            open: false,
            dismissWidget: (slot) =>
                set((state) => {
                    const next = { ...state.pageWidgets };
                    disposeSurface(next[slot]?.surfaceId);
                    delete next[slot];
                    return { pageWidgets: next };
                }),
            setOpen: (open) => set({ open }),
            reset: () => {
                activeRequest?.abort();
                disposeConversation(get());
                set(newConversation());
            },
            note: (text) =>
                set((state) => ({
                    entries: [...state.entries, { id: newId(), role: 'system', text }],
                })),
            send: async (text, locale) => {
                const content = text.trim();
                if (!content || get().busy) return;
                const threadId = get().threadId;
                const userEntry: ChatEntry = { id: newId(), role: 'user', text: content };
                set((state) => ({ entries: [...state.entries, userEntry], busy: true }));
                trackEvent('assistant_prompt', { value: { length: content.length } });
                const controller = new AbortController();
                activeRequest = controller;
                const history = chatHistory(get().entries);
                let cartResult = '';
                const reply: ChatEntry = { id: newId(), role: 'assistant' };
                const started = performance.now();
                let firstSurfaceMs: number | null = null;
                let rawResponseText = '';
                const push = (patch: Partial<ChatEntry>) =>
                    set((state) => {
                        if (state.threadId !== threadId) return state;
                        const entries = [...state.entries];
                        const index = entries.findIndex((entry) => entry.id === reply.id);
                        if (index < 0) entries.push({ ...reply, ...patch });
                        else entries[index] = { ...entries[index], ...patch };
                        return { entries };
                    });
                const onEvent = (event: AgentEvent) => {
                    if (get().threadId !== threadId) return;
                    if (event.type === 'CUSTOM') {
                        switch (event.name) {
                            case 'quick_order': {
                                if (cartResult) return;
                                const result = applyQuickOrder(
                                    event.value,
                                    locale,
                                    addProductToCart,
                                );
                                cartResult = '\n\n' + result.message;
                                if (result.added) set({ pendingRoute: 'cart' });
                                push({
                                    text: safeAssistantText(rawResponseText, locale) + cartResult,
                                });
                                return;
                            }
                            case 'page_widget': {
                                const data = readWidget(event.value);
                                if (data)
                                    set((state) => ({
                                        pageWidgets: {
                                            ...state.pageWidgets,
                                            [data.slot]: data.widget,
                                        },
                                    }));
                                return;
                            }
                            case 'open_ai_page': {
                                const pendingPage = readPage(event.value);
                                if (pendingPage) set({ pendingPage });
                                return;
                            }
                            case 'a2ui': {
                                if (!Array.isArray(event.value)) return;
                                const surfaceId = applyA2ui(event.value);
                                if (!surfaceId) return;
                                firstSurfaceMs ??= Math.round(performance.now() - started);
                                push({ surfaceId, a2ui: event.value });
                                trackEvent('a2ui_render', {
                                    surfaceId,
                                    value: {
                                        ms: firstSurfaceMs,
                                        components: componentTypes(event.value),
                                    },
                                });
                            }
                        }
                        return;
                    }
                    if (event.type === 'TEXT_MESSAGE_CONTENT') {
                        rawResponseText += event.delta;
                        push({ text: safeAssistantText(rawResponseText, locale) + cartResult });
                    } else if (event.type === 'STATE_SNAPSHOT') {
                        set({ agentState: event.snapshot });
                    } else if (event.type === 'RUN_ERROR') {
                        push({ text: event.message + cartResult, error: true });
                    }
                };
                try {
                    await runAgent(
                        {
                            threadId,
                            runId: newId(),
                            messages: history,
                            state: { ...get().agentState, locale, ...currentPage() },
                        },
                        onEvent,
                        controller.signal,
                    );
                } catch (error) {
                    if (!controller.signal.aborted)
                        push({ error: true, text: errorMessage(error, locale) + cartResult });
                } finally {
                    if (activeRequest === controller) activeRequest = undefined;
                    if (get().threadId === threadId) set({ busy: false });
                }
            },
        }),
        {
            name: 'btb.assistant',
            storage: createJSONStorage(() => sessionStorage),
            partialize: (state) => ({
                owner: state.owner,
                threadId: state.threadId,
                entries: state.entries.slice(-30),
                agentState: state.agentState,
                pageWidgets: state.pageWidgets,
            }),
            // Dựng lại các surface hợp lệ gần nhất từ message đã lưu.
            onRehydrateStorage: () => (state) => {
                state?.entries.forEach((entry) => {
                    if (entry.role === 'assistant' && entry.text) {
                        const safe = safeAssistantText(entry.text, state.agentState.locale);
                        if (safe !== entry.text) {
                            entry.text = safe;
                            entry.a2ui = undefined;
                            entry.surfaceId = undefined;
                        }
                    }
                    if (entry.a2ui) applyA2ui(entry.a2ui);
                });
                // Khối gắn trên trang thường: giữ tối đa 2 giờ, dựng lại surface sau khi tải lại trang.
                const widgets: Record<string, PageWidget> = {};
                for (const [slot, widget] of Object.entries(state?.pageWidgets ?? {})) {
                    if (Date.now() - widget.at < 2 * 60 * 60 * 1000 && applyA2ui(widget.a2ui))
                        widgets[slot] = widget;
                }
                if (state) state.pageWidgets = widgets;
            },
        },
    ),
);

function disposeConversation(chat: AssistantState) {
    chat.entries.forEach((entry) => disposeSurface(entry.surfaceId));
    Object.values(chat.pageWidgets).forEach((widget) => disposeSurface(widget.surfaceId));
}

function syncChatOwner(auth: ReturnType<typeof useAuthStore.getState>) {
    if (auth.restoring) return;
    const owner = auth.session?.user.id ?? null;
    const chat = useAssistantStore.getState();
    if (owner !== chat.owner || (!owner && chat.entries.length > 0)) {
        activeRequest?.abort();
        disposeConversation(chat);
        useAssistantStore.setState({ ...newConversation(), owner, open: false });
    }
}

syncChatOwner(useAuthStore.getState());
useAuthStore.subscribe(syncChatOwner);

/** Loại component trong message updateComponents, ghi vào sự kiện a2ui_render (đếm số lần hiển thị). */
function componentTypes(messages: unknown[]): string[] {
    for (const message of messages) {
        const update = (message as { updateComponents?: { components?: { component?: string }[] } })
            .updateComponents;
        if (update?.components)
            return update.components.map((component) => component.component ?? '?');
    }
    return [];
}
