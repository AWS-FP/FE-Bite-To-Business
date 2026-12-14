import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Boxes, Network, RefreshCw, X } from 'lucide-react';
import { btbCatalog } from '../catalog/btbCatalog';
import { getMessageTrace, getSurfaceTree } from '../runtime/a2uiRuntime';

type Node = {
    id: string;
    component: string;
    children?: unknown;
    child?: unknown;
    [key: string]: unknown;
};

// Only expose structure. Do not display literals, customer data or event values.
function metadata(node: Node) {
    const labels = new Set<string>();
    function walk(value: unknown, key: string, depth: number) {
        if (!value || typeof value !== 'object' || depth > 10) return;
        if ('path' in value && typeof value.path === 'string') labels.add(key + ' → ' + value.path);
        if ('call' in value && typeof value.call === 'string') labels.add('ƒ ' + value.call);
        if (key === 'event' && 'name' in value && typeof value.name === 'string')
            labels.add('↗ ' + value.name);
        for (const [name, child] of Object.entries(value)) walk(child, name, depth + 1);
    }
    walk(node, '', 0);
    return [...labels];
}
function children(node: Node) {
    if (Array.isArray(node.children))
        return node.children.filter((id): id is string => typeof id === 'string');
    return typeof node.child === 'string' ? [node.child] : [];
}
function inspect(nodes: Map<string, Node>) {
    const visited = new Set<string>();
    const warnings: string[] = [];
    let depth = 0;
    function visit(id: string, ancestors: string[]) {
        if (ancestors.includes(id)) {
            warnings.push('Cycle · ' + id);
            return;
        }
        if (visited.has(id)) {
            warnings.push('Shared child · ' + id);
            return;
        }
        const node = nodes.get(id);
        if (!node) {
            warnings.push('Missing · ' + id);
            return;
        }
        visited.add(id);
        depth = Math.max(depth, ancestors.length + 1);
        if (!btbCatalog.components.has(node.component))
            warnings.push('Unknown · ' + node.component);
        for (const child of children(node)) visit(child, [...ancestors, id]);
    }
    visit('root', []);
    nodes.forEach((_, id) => {
        if (!visited.has(id)) warnings.push('Detached · ' + id);
    });
    return { warnings, depth };
}

function Branch({ id, nodes }: { id: string; nodes: Map<string, Node> }) {
    const node = nodes.get(id);
    if (!node) return null;
    const kids = children(node);
    const label = (
        <span className="inline-flex flex-wrap items-center gap-1 py-1">
            <b className="rounded bg-store-green px-1.5 py-0.5 text-white">{node.component}</b>
            <code className="text-store-muted">#{node.id}</code>
            {metadata(node).map((item) => (
                <code key={item} className="break-all rounded bg-store-mint px-1">
                    {item}
                </code>
            ))}
        </span>
    );
    return (
        <li>
            {kids.length ? (
                <details open>
                    <summary className="cursor-pointer">{label}</summary>
                    <ul className="ml-2 border-l border-store-line pl-2">
                        {kids.map((child) => (
                            <Branch key={child} id={child} nodes={nodes} />
                        ))}
                    </ul>
                </details>
            ) : (
                label
            )}
        </li>
    );
}

export default function WidgetTree({ surfaceId }: { surfaceId: string }) {
    const [open, setOpen] = useState(false);
    const { i18n } = useTranslation();
    const en = i18n.resolvedLanguage?.startsWith('en');
    const title = en ? 'Widget tree' : 'Cây widget';
    return (
        <>
            <button
                type="button"
                className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-store-green"
                onClick={() => setOpen(true)}
            >
                <Network size={14} />
                {title}
            </button>
            {open &&
                createPortal(
                    <Inspector surfaceId={surfaceId} en={!!en} close={() => setOpen(false)} />,
                    document.body,
                )}
        </>
    );
}
function Inspector({
    surfaceId,
    en,
    close,
}: {
    surfaceId: string;
    en: boolean;
    close: () => void;
}) {
    const [library, setLibrary] = useState(false);
    const [query, setQuery] = useState('');
    const [, refresh] = useState(0);
    const components: Node[] = getSurfaceTree(surfaceId)?.updateComponents.components ?? [];
    const nodes = new Map(components.map((node) => [node.id, node]));
    const counts = new Map<string, number>();
    components.forEach((node) => counts.set(node.component, (counts.get(node.component) ?? 0) + 1));
    const { warnings, depth } = inspect(nodes);
    const messages = getMessageTrace(surfaceId);
    const names = [...btbCatalog.components.keys()]
        .sort()
        .filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));
    return (
        <aside className="fixed inset-y-0 right-0 z-[9999] flex w-full max-w-md flex-col border-l border-store-line bg-white text-xs text-black shadow-2xl">
            <header className="space-y-3 border-b border-store-line p-4">
                <div className="flex items-center gap-3">
                    <strong className="flex-1">A2UI · v0.9</strong>
                    <button
                        type="button"
                        aria-label={en ? 'Refresh' : 'Làm mới'}
                        onClick={() => refresh((x) => x + 1)}
                    >
                        <RefreshCw size={16} />
                    </button>
                    <button type="button" aria-label={en ? 'Close' : 'Đóng'} onClick={close}>
                        <X size={18} />
                    </button>
                </div>
                <p className="font-mono">
                    {surfaceId} · {en ? 'Depth' : 'Độ sâu'} {depth}
                </p>
                <details>
                    <summary className="cursor-pointer font-semibold">
                        {en ? 'Recent messages' : 'Message gần nhất'} ({messages.length})
                    </summary>
                    <ol className="mt-2 max-h-32 list-inside list-decimal overflow-y-auto font-mono text-store-muted">
                        {messages.map((name, index) => (
                            <li key={index}>{name}</li>
                        ))}
                    </ol>
                </details>
                <div className="flex gap-2">
                    <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded p-2 aria-pressed:bg-store-green aria-pressed:text-white"
                        aria-pressed={!library}
                        onClick={() => setLibrary(false)}
                    >
                        <Network size={14} />
                        {en ? 'Tree' : 'Cây widget'} ({components.length})
                    </button>
                    <button
                        type="button"
                        className="inline-flex items-center gap-1 rounded p-2 aria-pressed:bg-store-green aria-pressed:text-white"
                        aria-pressed={library}
                        onClick={() => setLibrary(true)}
                    >
                        <Boxes size={14} />
                        {en ? 'Catalog' : 'Thư viện'} ({counts.size}/{btbCatalog.components.size})
                    </button>
                </div>
            </header>
            <div className="flex-1 overflow-auto p-4">
                {library ? (
                    <>
                        <input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={en ? 'Find a widget' : 'Tìm widget'}
                            className="mb-3 w-full rounded border border-store-line p-2"
                        />
                        {names.map((name) => (
                            <div key={name} className="border-b border-store-line py-2">
                                <span className="float-right font-bold text-store-green">
                                    {counts.get(name) ?? 0}×
                                </span>
                                <strong>{name}</strong>
                                <p className="mt-1 text-store-muted">{descriptions[name]}</p>
                            </div>
                        ))}
                    </>
                ) : (
                    <>
                        {warnings.map((warning, index) => (
                            <p key={index} className="mb-2 text-red-700">
                                {warning}
                            </p>
                        ))}
                        {!warnings.some((w) => w.startsWith('Cycle') || w.startsWith('Shared')) && (
                            <ul>
                                <Branch id="root" nodes={nodes} />
                            </ul>
                        )}
                    </>
                )}
            </div>
        </aside>
    );
}

const descriptions: Record<string, string> = {
    LayoutGrid: 'Responsive groups of child IDs. Prefer this over Row for wide blocks.',
    ProductList: 'Compact product rows for scanning a ranked list in a narrow space.',
    ProductSpotlight: 'Emphasize one bound product with its image and key details.',
    Text: 'Short plain copy or a supported text binding. No commercial values in literals.',
    Row: 'Small inline elements. Use child IDs.',
    Column: 'Vertical flow of child IDs.',
    Card: 'Frame one child.',
    Divider: 'Separate two groups.',
    Button: 'One Text child and a permitted event.',
    TextField: 'Bind value to /form/<name> for short customer input.',
    ChoicePicker: 'Choose among 2–8 explicit options. Bind selections to /form/<name>.',
    CheckBox: 'Boolean choice bound to /form/<name>.',
    PageHeader: 'One concise title for a page.',
    Section: 'Page section with one child. Highlight at most one.',
    ProductGrid: 'Responsive product cards bound to a populated list.',
    ProductTable:
        'Page comparison. Use name, pack, price and the requested fields. Renderer computes highlights.',
    ProductCarousel: 'Horizontal browsing of product cards.',
    ProductCard: 'One product bound by index.',
    PriceTiers: 'Quantity breaks from one product.',
    ProductFacts:
        'Requested fields from a single product. Distinguish storage, origin, nutrition, technical, compliance and description.',
    InventoryBadge: "One product's stock status.",
    BannerCarousel: 'Published banners from /home/banners.',
    CategoryGrid: 'Available categories at /categories.',
    ComboList: 'Bundle contents and servings from /home/combos.',
    ReorderList: 'Prior purchases with quantities from /reorder only.',
    CartSummary: "Summary from the customer's local cart. Never write a total.",
    PromotionList: 'Active offers at /home/promotions.',
    Notice: 'Brief explanation, limitation or empty state.',
    ClarifyQuestion: 'Ask one missing detail and offer relevant choices.',
    SuggestedPrompts: 'Short follow-ups sent only when selected.',
    NutritionTable: 'Compare nutrition data and its source or missing evidence.',
    ProductStats: 'Summarize a product list using real values.',
    ProductPriceChart: 'Visualize prices per selling unit. Avoid ranking unlike packs.',
    ProductCompareCards: 'Key facts side by side for a few products.',
    ProductShowcase: 'One prominent visual collection per page.',
    BentoGrid: 'Mixed-size editorial product cards for discovery.',
    ProductMarquee: 'One moving collection on a discovery page only.',
    OrderStatusList: 'Private order and package progress. Backend only.',
    PurchasePlanner:
        'Interactive quantity, MOQ, step, stock and estimated item cost for a selectable product. No cart mutation.',
    StockCoverage:
        'Compare sellable stock against MOQ and step across a product list, including unknown or insufficient stock.',
};
