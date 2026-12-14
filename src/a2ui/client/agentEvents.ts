import { z } from 'zod';

const id = z.string().min(1);
const snapshot = z.object({
    locale: z.enum(['vi', 'en']).optional(),
    view: z.enum(['grid', 'table']).nullish(),
    density: z.enum(['compact', 'comfortable']).nullish(),
    lastQuery: z.string().nullish(),
    lastSort: z.string().nullish(),
    lastIntents: z.array(z.string()).optional(),
    pageFallback: z.boolean().optional(),
    validationErrors: z.array(z.string()).optional(),
    personalized: z.boolean().optional(),
    profileEvents: z.number().optional(),
});

// AG-UI is the outer stream. Only the a2ui payloads go through the SDK processor.
const custom = <N extends string, S extends z.ZodTypeAny>(name: N, value: S) =>
    z.object({ type: z.literal('CUSTOM'), name: z.literal(name), value });
const surface = z.object({ slot: id, messages: z.array(z.unknown()) }).passthrough();
export const agentEventSchema = z.union([
    z.object({ type: z.literal('RUN_STARTED'), runId: id }),
    z.object({ type: z.literal('TEXT_MESSAGE_START'), messageId: id }),
    z.object({ type: z.literal('TEXT_MESSAGE_CONTENT'), messageId: id, delta: z.string() }),
    z.object({ type: z.literal('TEXT_MESSAGE_END'), messageId: id }),
    z.object({ type: z.literal('STATE_SNAPSHOT'), snapshot }),
    z.object({ type: z.literal('RUN_FINISHED'), runId: id }),
    z.object({ type: z.literal('RUN_ERROR'), code: id, message: z.string() }),
    custom('a2ui', z.array(z.unknown()).min(1)),
    custom('page_widget', surface),
    custom('home_moment', surface),
    custom('moment_captions', z.record(z.object({ title: z.string(), line: z.string() }))),
    custom(
        'quick_order',
        z.object({ items: z.array(z.object({}).passthrough()).min(1), open: z.literal('cart') }),
    ),
    custom(
        'open_ai_page',
        z.object({
            prompt: id,
            subject: z.string().optional(),
            view: z.literal('table').optional(),
        }),
    ),
    custom('a2ui_locales', z.object({ surfaceId: id, locales: z.record(z.unknown()) })),
]);
export type AgentEvent = z.infer<typeof agentEventSchema>;
