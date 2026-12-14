import { agentEventSchema, type AgentEvent } from './agentEvents';

// SSE tách các sự kiện bằng dòng trống. Một gói mạng có thể cắt giữa một chữ tiếng Việt.
export async function readAgentStream(
    body: ReadableStream<Uint8Array>,
    onEvent: (event: AgentEvent) => void,
) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
        while (true) {
            const { value, done } = await reader.read();
            buffer += decoder.decode(value, { stream: !done });
            const blocks = buffer.split(/\r?\n\r?\n/);
            buffer = done ? '' : (blocks.pop() ?? '');
            for (const block of blocks) {
                const event = parseEvent(block);
                if (!event) continue;
                onEvent(event);
                if (event.type === 'RUN_FINISHED' || event.type === 'RUN_ERROR') return;
            }
            if (done) throw new Error('Agent stream ended before the final event');
        }
    } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
    }
}

function parseEvent(block: string): AgentEvent | undefined {
    const data = block
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n');
    if (!data) return;
    try {
        const event = agentEventSchema.safeParse(JSON.parse(data));
        return event.success ? event.data : undefined;
    } catch {
        // Chỉ bỏ qua JSON hỏng. Lỗi khi xử lý sự kiện phải được báo cho nơi gọi.
        return;
    }
}
