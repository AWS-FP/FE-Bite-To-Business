import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import SearchInput from '@/components/common/SearchInput';
import Select from '@/components/common/Select';
import type { WarehouseProductStatusFilter } from '@/types/logistics/warehouseProduct';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import { Dialog } from '@/components/ecommerce/EcommerceUI';
import ListSkeleton from '@/components/common/ListSkeleton';
import { useLogisticsText } from '@/hooks/logistics/useLogisticsText';
import { getEditableProducts } from '@/services/logistics/warehouseProductService';

export default function WarehouseProductPicker({ onSelect, onClose }: {
    onSelect: (id: string) => void; onClose: () => void;
}) {
    const { tr, english } = useLogisticsText();
    const [keyword, setKeyword] = useState('');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(0);
    const [status, setStatus] = useState<WarehouseProductStatusFilter>('DRAFT');
    const term = keyword.trim();
    useEffect(() => {
        if (term === query) return;
        const timer = window.setTimeout(() => { setQuery(term); setPage(0); }, 300);
        return () => window.clearTimeout(timer);
    }, [term, query]);
    const enabled = term === query;
    const result = useQuery({
        queryKey: ['logistics', 'editable-products', enabled ? query : null, status, page],
        queryFn: ({ signal }) => getEditableProducts(query, page, status, signal),
        enabled,
        staleTime: 30_000,
    });
    const rows = result.data?.items ?? [];
    const invalidStatusResult = status !== 'ALL' && rows.some(product => product.status !== status);
    return (
        <Dialog title={tr('Chọn sản phẩm cần chỉnh sửa')} onClose={onClose} wide>
            <p className="mb-3 text-sm text-store-muted">{tr('Chỉ sản phẩm nháp mới được chỉnh sửa. Vui lòng chọn sản phẩm nháp khác.')}</p>
            <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(155px,200px)]">
                <SearchInput label={tr('Tìm sản phẩm theo tên hoặc SKU')} placeholder={tr('Tìm tên hoặc mã SKU')}
                    value={keyword} maxLength={160} onChange={setKeyword} />
                <Select ariaLabel={tr('Trạng thái')} value={status} onValueChange={value => {
                    if (value !== 'DRAFT' && value !== 'PUBLISHED' && value !== 'ALL') return;
                    setStatus(value);
                    setPage(0);
                }}>
                    <option value="DRAFT">{tr('Bản nháp')}</option>
                    <option value="PUBLISHED">{tr('Đã đăng bán')}</option>
                    <option value="ALL">{tr('Tất cả trạng thái')}</option>
                </Select>
            </div>
            {!enabled || result.isPending ? <ListSkeleton count={5} image lines={2} action={false} /> : result.isError || invalidStatusResult ? (
                <p role="alert" className="py-4 text-red-700">{tr('Không tải được danh sách sản phẩm.')}</p>
            ) : rows.length === 0 ? <p className="py-4 text-store-muted">{tr('Không tìm thấy sản phẩm.')}</p> : (
                <div className="divide-y divide-store-line">
                    {rows.map(product => <button type="button" key={product.id} disabled={product.status !== 'DRAFT'} onClick={() => { if (product.status === 'DRAFT') onSelect(product.id); }}
                        className="flex w-full items-center gap-3 rounded px-2 py-3 text-left hover:bg-white focus-visible:bg-white">
                        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded border border-store-line bg-white">
                            {product.imageUrl ? <img src={product.imageUrl} alt="" className="size-full object-contain" loading="lazy" /> : <Package size={20} />}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block break-words text-sm font-semibold">{english ? product.nameEn || product.nameVi : product.nameVi}</span>
                            <span className="text-xs text-store-muted">{product.sku}</span>
                        </span>
                        <StatusBadge className="shrink-0" tone={product.status === 'DRAFT' ? 'warning' : 'success'}>{tr(product.status === 'DRAFT' ? 'Bản nháp' : 'Đã đăng bán')}</StatusBadge>
                    </button>)}
                </div>
            )}
            {enabled && !invalidStatusResult && result.data && <Pagination variant="numbered" page={page} totalPages={result.data.totalPages} loading={result.isFetching} onPageChange={setPage} />}
        </Dialog>
    );
}
