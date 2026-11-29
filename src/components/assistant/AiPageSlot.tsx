import { A2uiSurface } from '@a2ui/react/v0_9';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getSurface } from '@/a2ui/runtime/a2uiRuntime';
import { useAssistantStore } from '@/a2ui/runtime/assistantStore';

/**
 * Vị trí trên trang thường để trợ lý gắn thêm một khối giao diện hỗ trợ (vd. "Lựa chọn tương tự" trên giỏ hàng
 * sau khi đặt nhanh). Không có khối thì không chiếm chỗ; khách đóng được bất cứ lúc nào.
 */
export default function AiPageSlot({ slot }: { slot: string }) {
    const { i18n } = useTranslation();
    const en = i18n.resolvedLanguage?.startsWith('en');
    const widget = useAssistantStore((state) => state.pageWidgets[slot]);
    const dismiss = useAssistantStore((state) => state.dismissWidget);
    const surface = widget ? getSurface(widget.surfaceId) : undefined;
    if (!surface) return null;
    return (
        <section className="btb-rise relative rounded-2xl border border-store-ink/20 bg-white p-5 sm:p-6">
            <button
                type="button"
                onClick={() => dismiss(slot)}
                aria-label={en ? 'Close' : 'Đóng'}
                className="absolute right-3 top-3 grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-store-muted hover:bg-surface-soft hover:text-store-ink"
            >
                <X size={16} aria-hidden="true" />
            </button>
            <div className="a2ui-surface pr-8 text-store-ink">
                <A2uiSurface surface={surface} />
            </div>
        </section>
    );
}
