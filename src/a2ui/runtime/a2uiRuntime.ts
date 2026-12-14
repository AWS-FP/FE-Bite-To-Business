import { A2uiMessageListSchema, MessageProcessor, type ActionPayload } from '@a2ui/web_core/v0_9';
import type { ReactComponentImplementation } from '@a2ui/react/v0_9';
import { ALLOWED_ACTIONS, btbCatalog, BTB_CATALOG_ID } from '../catalog/btbCatalog';
import type { A2uiProduct } from '../catalog/productTypes';
import { trackEvent } from '../telemetry/interactionTracker';

/**
 * Runtime A2UI dùng chung cho khung chat và trang do AI dựng:
 * một MessageProcessor, kiểm tra catalog, lưu data model hợp lệ gần nhất của từng surface,
 * và chuyển action (đã qua allowlist) tới handler của ứng dụng.
 */
export type ActionHandler = (action: ActionPayload, product: A2uiProduct | null) => void;

let actionHandler: ActionHandler | null = null;
let processor: MessageProcessor<ReactComponentImplementation> | null = null;
export function setA2uiActionHandler(handler: ActionHandler | null) {
    actionHandler = handler;
}

export function getProcessor() {
    if (!processor) {
        processor = new MessageProcessor<ReactComponentImplementation>([btbCatalog], (action) => {
            if (!ALLOWED_ACTIONS.has(action.name)) return;
            const product = findProduct(action.surfaceId, action.context?.productId);
            trackEvent('a2ui_action', {
                surfaceId: action.surfaceId,
                component: action.sourceComponentId,
                target:
                    typeof action.context?.productId === 'string'
                        ? action.context.productId
                        : undefined,
                // componentType để BE tính tỷ lệ bấm/hiển thị của từng loại widget (hồ sơ thói quen).
                value: {
                    name: action.name,
                    componentType: componentType(action.surfaceId, action.sourceComponentId),
                },
            });
            actionHandler?.(action, product);
        });
    }
    return processor;
}

// Development diagnostics store operation names only. Surface disposal releases the trace.
const traces = new WeakMap<object, string[]>();

export function getMessageTrace(surfaceId: string): readonly string[] {
    const surface = getSurface(surfaceId);
    return surface ? (traces.get(surface) ?? []) : [];
}

// Validate the whole batch before touching an active surface. The SDK owns the
// data model and component map, including incremental updates and deletions.
function validateBatch(messages: unknown[]) {
    const batch = A2uiMessageListSchema.parse(messages);
    const active = new Set(getProcessor().model.surfacesMap.keys());
    for (const message of batch) {
        const operation =
            'createSurface' in message
                ? message.createSurface
                : 'updateComponents' in message
                  ? message.updateComponents
                  : 'updateDataModel' in message
                    ? message.updateDataModel
                    : message.deleteSurface;
        const id = operation.surfaceId;
        if (message.version !== 'v0.9' || !/^(chat|page)-[a-z0-9-]{1,40}$/.test(id))
            throw new Error('Invalid protocol version or surface ID');
        if ('createSurface' in message) {
            const create = message.createSurface;
            if (
                create.catalogId !== BTB_CATALOG_ID ||
                create.sendDataModel !== undefined ||
                create.theme !== undefined
            )
                throw new Error('Unsupported catalog or surface options');
            active.add(id);
            continue;
        }
        if (!active.has(id)) throw new Error('Unknown surface');
        if ('deleteSurface' in message) active.delete(id);
        if ('updateDataModel' in message) {
            const path = message.updateDataModel.path ?? '/';
            if (
                !/^(?:\/|(?:\/[A-Za-z0-9_-]+)+)$/.test(path) ||
                path
                    .split('/')
                    .some((key) => ['__proto__', 'prototype', 'constructor'].includes(key))
            )
                throw new Error('Invalid data path');
        }
        if ('updateComponents' in message) {
            const nodes = message.updateComponents.components;
            const ids = new Set<string>();
            if (nodes.length > (id.startsWith('chat-') ? 25 : 45))
                throw new Error('Too many components');
            for (const node of nodes) {
                if (
                    typeof node.id !== 'string' ||
                    !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(node.id) ||
                    ids.has(node.id) ||
                    !btbCatalog.components.has(node.component)
                )
                    throw new Error('Invalid component or duplicate ID');
                ids.add(node.id);
            }
        }
    }
    return batch;
}

export function applyA2ui(messages: unknown[]): string | undefined {
    let surfaceId: string | undefined;
    const created: string[] = [];
    try {
        for (const message of validateBatch(messages)) {
            if ('createSurface' in message) {
                surfaceId = message.createSurface.surfaceId;
                // Rehydrating the same saved conversation can replay a creation.
                if (getSurface(surfaceId)) continue;
                created.push(surfaceId);
            } else if ('updateComponents' in message) {
                surfaceId = message.updateComponents.surfaceId;
            } else if ('updateDataModel' in message) {
                surfaceId = message.updateDataModel.surfaceId;
            } else if (message.deleteSurface.surfaceId === surfaceId) surfaceId = undefined;
            getProcessor().processMessages(message);
            if (import.meta.env.DEV && surfaceId) {
                const surface = getSurface(surfaceId);
                const operation = Object.keys(message).find((key) => key !== 'version');
                if (surface && operation) {
                    const recent = traces.get(surface) ?? [];
                    traces.set(surface, [...recent.slice(-15), operation]);
                }
            }
        }
        return surfaceId;
    } catch {
        created.forEach(disposeSurface);
        trackEvent('a2ui_rejected', { value: { reason: 'Invalid A2UI batch' } });
        return undefined;
    }
}

export function disposeSurface(surfaceId?: string) {
    if (surfaceId && getSurface(surfaceId)) {
        getProcessor().processMessages({ version: 'v0.9', deleteSurface: { surfaceId } });
    }
}

export function getSurface(surfaceId: string | undefined) {
    return surfaceId ? getProcessor().model.surfacesMap.get(surfaceId) : undefined;
}

export function getSurfaceTree(surfaceId: string | undefined) {
    const surface = getSurface(surfaceId);
    if (!surface) return undefined;
    const components = Array.from(surface.componentsModel.values, (node) => ({
        ...node.properties,
        id: node.id,
        component: node.type,
    }));
    return { updateComponents: { surfaceId, components } };
}

function componentType(surfaceId: string, componentId: string) {
    return getSurface(surfaceId)?.componentsModel.get(componentId)?.type;
}

function findProduct(surfaceId: string, productId: unknown): A2uiProduct | null {
    if (typeof productId !== 'string') return null;
    const stack: unknown[] = [getSurface(surfaceId)?.dataModel.get('/')];
    while (stack.length) {
        const value = stack.pop();
        if (Array.isArray(value)) stack.push(...value);
        else if (value && typeof value === 'object') {
            if (
                (value as { productId?: unknown }).productId === productId &&
                'minOrderQuantity' in value
            ) {
                return value as A2uiProduct;
            }
            stack.push(...Object.values(value));
        }
    }
    return null;
}
