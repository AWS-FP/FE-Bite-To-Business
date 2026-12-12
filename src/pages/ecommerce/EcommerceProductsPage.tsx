import { readSellingSpec } from '@/utils/logistics/warehouseProductForm';
import Button from '@/components/common/Button';
import SearchInput from '@/components/common/SearchInput';
import { ExecutiveTableSkeleton } from '@/components/ecommerce/ExecutiveSkeletons';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ClipboardList, Package, RefreshCw, Search } from 'lucide-react';
import { executiveUi } from '@/constants/ecommerce/executiveUi';
import { useExecutiveText } from '@/hooks/ecommerce/useExecutiveText';
import { ExecutiveBadge, ExecutivePagination, ExecutiveSelect } from '@/components/ecommerce/ExecutiveControls';
import { ExecutiveEmpty, ExecutiveError, ExecutiveHeading, ExecutivePanel } from '@/components/ecommerce/ExecutiveUI';
import type { AdminProduct } from '@/types/ecommerce/executiveAdmin';
import { formatVnd } from '@/services/ecommerce/executiveReadService';
import { useExecutiveProductCatalog } from '@/hooks/ecommerce/useExecutiveProductCatalog';

import ProductDrawer from '@/components/ecommerce/ProductDrawer';

export default function EcommerceProductsPage() {
    const tr = useExecutiveText(),
        qc = useQueryClient();
    const { q, draft, setDraft, status, changeStatus, page, setPage,
        submitSearch, products, brandMap, categoryMap } = useExecutiveProductCatalog();
    const [selected, setSelected] = useState<AdminProduct | null>(null);
    const rows = products.data?.items ?? [];
    return (
        <div className="space-y-6">
            <ExecutiveHeading
                number="02"
                eyebrow="CATALOG / PRICING"
                title={tr('Quản lý sản phẩm', 'Product management')}
                description={tr(
                    'Toàn bộ sản phẩm, giá bán, giá sỉ, trạng thái và VAT.',
                    'Manage all products, selling prices, wholesale tiers, publication status and VAT.',
                )}
                action={
                    <Button
                        variant="outline"
                        type="button"
                        onClick={() =>
                            void qc.invalidateQueries({ queryKey: ['ecom', 'products'] })
                        }
                    >
                        <RefreshCw size={16} />
                        {tr('Làm mới', 'Refresh')}
                    </Button>
                }
            />
            <ExecutivePanel
                title={tr('Danh mục sản phẩm', 'Product catalog')}
                caption={
                    products.data
                        ? `${products.data.total.toLocaleString('vi-VN')} ${tr('sản phẩm', 'products')}`
                        : ''
                }
            >
                <form
                    className="grid items-center gap-3 bg-[#f8faf6] p-4 sm:grid-cols-[minmax(230px,1fr)_190px_auto] sm:p-5"
                    onSubmit={(e) => {
                        e.preventDefault();
                        submitSearch();
                    }}
                >
                    <SearchInput value={draft} onChange={setDraft}
                        label={tr('Tìm sản phẩm', 'Search products')}
                        placeholder={tr('Tìm SKU hoặc tên sản phẩm...', 'Search SKU or product name...')} />
                    <ExecutiveSelect
                        value={status}
                        ariaLabel={tr('Trạng thái', 'Status')}
                        onValueChange={(value) => {
                            changeStatus(value);
                        }}
                    >
                        <option value="">{tr('Tất cả trạng thái', 'All statuses')}</option>
                        {['DRAFT', 'PUBLISHED', 'ARCHIVED'].map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </ExecutiveSelect>
                    <Button type="submit" variant="primary" size="lg" className="shrink-0">
                        <Search size={16} />
                        {tr('Tìm kiếm', 'Search')}
                    </Button>
                </form>
                {q && (
                    <p className="px-5 pb-3 text-xs font-semibold text-[#40634f]" role="status">
                        {tr('Kết quả tìm kiếm cho', 'Search results for')} “{q}”
                        {products.data && ` · ${products.data.total.toLocaleString('vi-VN')} ${tr('sản phẩm', 'products')}`}
                    </p>
                )}
                {products.isLoading ? (
                    <ExecutiveTableSkeleton cells={["product", "text", "double", "double", "double", "text", "text", "badge", "action"]} count={5} tableClass="w-full min-w-[1080px] border-collapse text-left text-sm" cellClass={executiveUi.td} />
                ) : products.isError ? (
                    <div className="p-5">
                        <ExecutiveError
                            message={tr(
                                'Không tải được danh mục quản trị. Kiểm tra token E-commerce.',
                                'Unable to load executive catalog. Check your role/session.',
                            )}
                            retry={() => void products.refetch()}
                        />
                    </div>
                ) : !rows.length ? (
                    <ExecutiveEmpty
                        title={tr('Không có sản phẩm phù hợp', 'No matching products')}
                        description={tr('Hãy thử bộ lọc khác.', 'Try a different filter.')}
                    />
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
                            <thead>
                                <tr>
                                    {[
                                        tr('Sản phẩm', 'Product'),
                                        'SKU',
                                        tr('Thương hiệu / danh mục', 'Brand / category'),
                                        tr('Giá niêm yết / Sale', 'List / sale'),
                                        tr('Đơn vị / MOQ', 'Unit / MOQ'),
                                        tr('Quy cách bán','Selling spec'),
                                'VAT',
                                        tr('Trạng thái', 'Status'),
                                        tr('Thao tác', 'Action'),
                                    ].map((h) => (
                                        <th key={h} className={executiveUi.th}>
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((p) => (
                                    <tr key={p.id} className="hover:bg-[#f7fbf7]">
                                        <td className={executiveUi.td}>
                                            <div className="flex min-w-[200px] items-center gap-3">
                                                {p.imageUrl ? (
                                                    <img
                                                        alt=""
                                                        src={p.imageUrl}
                                                        loading="lazy"
                                                        className="size-12 rounded-xl border object-contain"
                                                    />
                                                ) : (
                                                    <span className="grid size-12 place-items-center rounded-xl bg-[#eef4eb]">
                                                        <Package size={18} />
                                                    </span>
                                                )}
                                                <div className="min-w-0">
                                                    <strong className="line-clamp-2">
                                                        {tr(p.nameVi, p.nameEn)}
                                                    </strong>
                                                    <span className="mt-1 block text-[11px] text-[#6d8575]">
                                                        {tr(
                                                            p.packageSpecVi ?? '—',
                                                            p.packageSpecEn ?? '—',
                                                        )}
                                                    </span>
                                                    <span className="mt-1 block text-[11px] text-[#829789]">
                                                        {tr('Cập nhật', 'Updated')}:{' '}
                                                        {new Date(p.updatedAt).toLocaleDateString(
                                                            'vi-VN',
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td
                                            className={`${executiveUi.td} max-w-[160px] break-all font-mono text-xs`}
                                        >
                                            {p.sku}
                                        </td>
                                        <td className={executiveUi.td}>
                                            <strong className="block text-xs">
                                                {brandMap.get(p.brandId ?? '') ?? '—'}
                                            </strong>
                                            <span className="mt-1 block text-xs text-[#6e8274]">
                                                {tr(
                                                    categoryMap.get(p.categoryId ?? '')?.nameVi ??
                                                        '—',
                                                    categoryMap.get(p.categoryId ?? '')?.nameEn ??
                                                        '—',
                                                )}
                                            </span>
                                        </td>
                                        <td className={executiveUi.td}>
                                            <strong className="block">
                                                {formatVnd(p.listPrice)}
                                            </strong>
                                            <span className="text-xs text-[#2d7651]">
                                                {p.salePrice != null ? formatVnd(p.salePrice) : '—'}
                                            </span>
                                        </td>
                                        <td className={executiveUi.td}>
                                            <strong>{p.unitCode}</strong>
                                            <span className="block text-xs text-[#6b8874]">
                                                MOQ {p.minOrderQuantity}
                                            </span>
                                        </td>
                                        <td className={executiveUi.td}>{tr(readSellingSpec(p.technicalVi ?? null), readSellingSpec(p.technicalEn ?? null)) || readSellingSpec(p.technicalVi ?? null) || readSellingSpec(p.technicalEn ?? null) || '—'}</td>
                                    <td className={executiveUi.td}>
                                            {p.vatRate == null ? '—' : `${p.vatRate}%`}
                                        </td>
                                        <td className={executiveUi.td}>
                                            <ExecutiveBadge status={p.status} />
                                        </td>
                                        <td className={executiveUi.td}>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() => setSelected(p)}
                                            >
                                                <ClipboardList size={16} />
                                                {tr('Chi tiết', 'Details')}
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                {products.data && (
                    <ExecutivePagination
                        page={page}
                        loading={products.isFetching}
                        totalPages={products.data.totalPages}
                        onChange={setPage}
                        tr={tr}
                    />
                )}
            </ExecutivePanel>
            {selected && (
                <ProductDrawer
                    key={selected.id}
                    product={selected}
                    category={tr(
                        categoryMap.get(selected.categoryId ?? '')?.nameVi ?? '—',
                        categoryMap.get(selected.categoryId ?? '')?.nameEn ?? '—',
                    )}
                    brand={brandMap.get(selected.brandId ?? '') ?? '—'}
                    onClose={() => setSelected(null)}
                />
            )}
        </div>
    );
}
