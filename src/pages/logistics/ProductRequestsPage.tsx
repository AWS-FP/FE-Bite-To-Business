import Button from '@/components/common/Button';
import StatusBadge from '@/components/common/StatusBadge';
import SearchInput from '@/components/common/SearchInput';
import ListSkeleton from '@/components/common/ListSkeleton';
import { useLogisticsText } from '@/hooks/logistics/useLogisticsText';
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createPortal } from 'react-dom';
import {
    CalendarDays,
    ExternalLink,
    MessageSquare,
    PackagePlus,
    PackageSearch,
} from 'lucide-react';
import Select from '@/components/common/Select';
import { useDebouncedSearch } from '@/hooks/ecommerce/useDebouncedSearch';
import Pagination from '@/components/common/Pagination';
import LogisticsPageShell from '@/components/logistics/LogisticsPageShell';
import ProductCreateWizard from '@/components/logistics/ProductCreateWizard';
import { productRequestListKey, useProductRequests } from '@/hooks/logistics/useLogisticsData';
import type { WarehouseProductRequest } from '@/types/logistics/logistics';
import { getCatalogProducts } from '@/services/customer/catalogReadService';
import { http } from '@/services/axiosClient';

type ResponseStep = 'choice' | 'reject' | 'confirm';
const requestStatuses = ['PENDING', 'ADDED', 'REJECTED'] as const;

function referenceLink(value?: string | null) {
    if (!value) return null;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
    } catch {
        return null;
    }
}

function RequestCard({
    item,
    english,
    tr,
    onRespond,
    onCreate,
}: {
    item: WarehouseProductRequest;
    english: boolean;
    tr: (value: string) => string;
    onRespond: () => void;
    onCreate: () => void;
}) {
    const actionable = item.status === 'PENDING';
    const reference = referenceLink(item.referenceUrl);
    const created = new Date(item.createdAt);
    return (
        <article className="grid gap-4 rounded-xl border-2 border-solid border-black bg-[#fffefb] p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <StatusBadge status={item.status}>{tr(item.status)}</StatusBadge>
                    {!Number.isNaN(created.getTime()) && (
                        <time
                            dateTime={item.createdAt}
                            className="inline-flex items-center gap-1.5 text-xs text-store-muted"
                        >
                            <CalendarDays size={14} aria-hidden="true" />
                            {tr('Ngày gửi:')}{' '}
                            {created.toLocaleDateString(english ? 'en-GB' : 'vi-VN')}
                        </time>
                    )}
                </div>
                <h3 className="mt-3 break-words font-heading text-base font-bold leading-6 text-store-ink">
                    {item.productName}
                </h3>
                <p className="mt-1 text-sm break-all text-store-muted">
                    Email · {item.contactEmail || '—'}
                </p>
                {item.customerNote && (
                    <div className="mt-3 rounded-lg bg-[#f6f5ef] px-3 py-2.5">
                        <p className="text-xs font-semibold text-store-muted">
                            {tr('Ghi chú của khách hàng')}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-store-ink">
                            {item.customerNote}
                        </p>
                    </div>
                )}
                {reference && (
                    <a
                        href={reference}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-store-green underline underline-offset-2"
                    >
                        {tr('Link tham khảo')} <ExternalLink size={13} aria-hidden="true" />
                    </a>
                )}
            </div>
            {actionable && (
                <div className="grid gap-2 sm:grid-cols-2 lg:w-44 lg:grid-cols-1">
                    <Button type="button" onClick={onRespond} variant="primary" className="px-3">
                        <MessageSquare size={16} aria-hidden="true" />
                        {tr('Phản hồi')}
                    </Button>
                    <Button type="button" onClick={onCreate} variant="secondary" className="px-3">
                        <PackagePlus size={16} aria-hidden="true" />
                        {tr('Tạo sản phẩm')}
                    </Button>
                </div>
            )}
        </article>
    );
}

export default function ProductRequestsPage() {
    const { tr, english } = useLogisticsText();
    const [status, setStatus] = useState('');
    const [requestSearch, setRequestSearch] = useState('');
    const [page, setPage] = useState(0);
    const queryClient = useQueryClient();
    const [selected, setSelected] = useState<WarehouseProductRequest | null>(null);
    const [creating, setCreating] = useState<WarehouseProductRequest | null>(null);
    const requestKeyword = useDebouncedSearch(requestSearch.trim());
    const waitingForSearch = requestSearch.trim() !== requestKeyword;
    const data = useProductRequests(page, requestKeyword, status, !waitingForSearch && !creating);
    const listLoading = waitingForSearch || data.isPending || data.isFetching;
    const [step, setStep] = useState<ResponseStep>('choice');
    const [note, setNote] = useState('');
    const [keyword, setKeyword] = useState('');
    const [search, setSearch] = useState('');
    const [productId, setProductId] = useState('');
    const [productPage, setProductPage] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const node = dialog.current;
        if (!selected || !node) return;
        node.showModal();
        return () => node.close();
    }, [selected]);
    useEffect(() => {
        if (step !== 'choice')
            dialog.current?.querySelector<HTMLElement>('input, textarea')?.focus();
    }, [step]);

    const productResults = useQuery({
        queryKey: ['logistics', 'request-response-products', productPage, search],
        queryFn: ({ signal }) =>
            getCatalogProducts({ page: productPage, size: 10, q: search || undefined, signal }),
        enabled: Boolean(selected) && step === 'confirm',
    });
    const products = productResults.data?.items ?? [];
    const productPages = productResults.data?.totalPages ?? 0;
    const loadingProducts = productResults.isPending || productResults.isFetching;

    function changeRequestSearch(value: string) {
        setRequestSearch(value);
        if (value.trim() !== requestSearch.trim()) setPage(0);
    }

    function changeStatus(value: string) {
        setStatus(value);
        setPage(0);
    }

    function openResponse(item: WarehouseProductRequest) {
        setSelected(item);
        setStep('choice');
        setNote('');
        setKeyword('');
        setSearch('');
        setProductId('');
        setProductPage(0);
        setError('');
        setMessage('');
    }

    async function respond(decision: 'ADDED' | 'REJECTED') {
        if (
            !selected ||
            busy ||
            (decision === 'REJECTED' && !note.trim()) ||
            (decision === 'ADDED' && !productId)
        )
            return;
        setBusy(true);
        setError('');
        try {
            await http.post(`/api/logistics/product-requests/${selected.id}/response`, {
                decision,
                note:
                    decision === 'REJECTED' ? note.trim() : 'Sản phẩm bạn yêu cầu đã được bổ sung.',
                productId: decision === 'ADDED' ? productId : null,
            });
            setSelected(null);
            setMessage(tr('Đã lưu phản hồi. Email sẽ được gửi nếu khách đã chọn nhận thông báo.'));
            // A response can remove the last item from a filtered page.
            if (page > 0) {
                void queryClient.invalidateQueries({
                    queryKey: productRequestListKey,
                    refetchType: 'none',
                });
                setPage(0);
            } else {
                void queryClient.invalidateQueries({ queryKey: productRequestListKey });
            }
        } catch {
            setError(
                tr('Không thể lưu phản hồi. Hãy kiểm tra sản phẩm đã được đăng bán và thử lại.'),
            );
        } finally {
            setBusy(false);
        }
    }

    if (creating)
        return <ProductCreateWizard request={creating} onClose={() => setCreating(null)} />;
    return (
        <LogisticsPageShell
            number="04"
            label={tr('Yêu cầu khách hàng')}
            title={tr('Yêu cầu sản phẩm')}
            description={tr('Tiếp nhận và phản hồi yêu cầu từ khách hàng.')}
        >
            <section className="space-y-4">
                <span role="status" className="sr-only">
                    {listLoading || data.isError
                        ? '—'
                        : (data.data?.totalElements ?? 0).toLocaleString(
                              english ? 'en-US' : 'vi-VN',
                          )}{' '}
                    {tr('kết quả')}
                </span>
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,240px)]">
                    <SearchInput
                        value={requestSearch}
                        onChange={changeRequestSearch}
                        maxLength={200}
                        label={tr('Tìm yêu cầu sản phẩm')}
                        placeholder={tr('Tìm tên sản phẩm, thương hiệu hoặc ghi chú...')}
                    />
                    <Select
                        value={status}
                        ariaLabel={tr('Trạng thái')}
                        onValueChange={changeStatus}
                    >
                        <option value="">{tr('Tất cả trạng thái')}</option>
                        {requestStatuses.map((value) => (
                            <option key={value} value={value}>
                                {tr(value)}
                            </option>
                        ))}
                    </Select>
                </div>
                <div className="space-y-3" aria-busy={listLoading}>
                    {message && (
                        <p
                            role="status"
                            className="rounded-lg border border-solid border-success/25 bg-surface-green p-3 text-sm text-success"
                        >
                            {message}
                        </p>
                    )}
                    {listLoading ? (
                        <ListSkeleton
                            count={3}
                            lines={3}
                            rowClassName="flex items-center justify-between gap-4 rounded-xl border border-solid border-[#e0e4dc] bg-[#fffefb] p-5 min-h-28"
                        />
                    ) : data.isError ? (
                        <div
                            role="alert"
                            className="rounded-xl border border-solid border-danger-line bg-white p-5 text-sm text-danger-strong"
                        >
                            <p>{tr('Không tải được dữ liệu. Vui lòng thử lại.')}</p>
                            <Button
                                type="button"
                                onClick={() => void data.refetch()}
                                variant="outline"
                                className="mt-3"
                            >
                                {tr('Làm mới')}
                            </Button>
                        </div>
                    ) : !data.data?.content.length ? (
                        <div className="flex flex-col items-center gap-3 rounded-xl border border-solid border-[#e0e4dc] bg-[#fffefb] px-5 py-12 text-center">
                            <PackageSearch
                                size={32}
                                className="text-store-sage"
                                aria-hidden="true"
                            />
                            <h3 className="font-heading text-base text-store-ink">
                                {tr('Không tìm thấy yêu cầu phù hợp.')}
                            </h3>
                            {(requestSearch || status) && (
                                <Button
                                    type="button"
                                    onClick={() => {
                                        changeRequestSearch('');
                                        changeStatus('');
                                    }}
                                    variant="outline"
                                >
                                    {tr('Xóa bộ lọc')}
                                </Button>
                            )}
                        </div>
                    ) : (
                        data.data.content.map((item) => (
                            <RequestCard
                                key={item.id}
                                item={item}
                                tr={tr}
                                english={english}
                                onRespond={() => openResponse(item)}
                                onCreate={() => setCreating(item)}
                            />
                        ))
                    )}
                </div>
                {!waitingForSearch && !data.isError && (
                    <Pagination
                        page={page}
                        totalPages={data.data?.totalPages ?? 0}
                        loading={listLoading}
                        onPageChange={setPage}
                    />
                )}
            </section>
            {selected &&
                createPortal(
                    <dialog
                        ref={dialog}
                        className="m-auto w-[calc(100%-2rem)] max-w-2xl overflow-visible bg-transparent p-0 backdrop:bg-black/50"
                        aria-labelledby="response-title"
                        onCancel={(event) => {
                            event.preventDefault();
                            if (!busy) setSelected(null);
                        }}
                        onClick={(event) => {
                            if (!busy && event.target === event.currentTarget) setSelected(null);
                        }}
                    >
                        <section
                            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-2 border-black bg-white p-5 shadow-2xl sm:p-7"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <h2 id="response-title" className="text-xl font-bold">
                                        {step === 'choice'
                                            ? tr('Phản hồi yêu cầu')
                                            : step === 'reject'
                                              ? tr('Lý do từ chối')
                                              : tr('Xác nhận sản phẩm')}
                                    </h2>
                                    <div className="mt-3 rounded-xl border border-store-line bg-store-cream p-3">
                                        <strong>{selected.productName}</strong>
                                        <p className="break-all text-sm text-store-muted">
                                            {selected.contactEmail || '—'}
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    type="button"
                                    aria-label={tr('Đóng')}
                                    disabled={busy}
                                    onClick={() => setSelected(null)}
                                    variant="outline"
                                    size="icon"
                                >
                                    ✕
                                </Button>
                            </div>
                            {step === 'choice' && (
                                <div className="mt-6 flex justify-end gap-3">
                                    <Button
                                        type="button"
                                        onClick={() => setStep('reject')}
                                        variant="dangerOutline"
                                    >
                                        {tr('Từ chối')}
                                    </Button>
                                    <Button
                                        type="button"
                                        onClick={() => setStep('confirm')}
                                        variant="primary"
                                    >
                                        {tr('Xác nhận')}
                                    </Button>
                                </div>
                            )}
                            {step === 'reject' && (
                                <form
                                    onSubmit={(event) => {
                                        event.preventDefault();
                                        void respond('REJECTED');
                                    }}
                                >
                                    <label
                                        className="mt-5 block font-semibold"
                                        htmlFor="rejection-reason"
                                    >
                                        {tr('Lý do từ chối *')}
                                    </label>
                                    <textarea
                                        id="rejection-reason"
                                        required
                                        maxLength={2000}
                                        value={note}
                                        onChange={(event) => setNote(event.target.value)}
                                        className="mt-2 min-h-28 w-full resize-none rounded border border-gray-400 p-3"
                                    />
                                    <div className="mt-5 flex justify-end gap-3">
                                        <Button
                                            type="button"
                                            onClick={() => setStep('choice')}
                                            disabled={busy}
                                            variant="outline"
                                        >
                                            {tr('Quay lại')}
                                        </Button>
                                        <Button
                                            type="submit"
                                            disabled={busy || !note.trim()}
                                            variant="danger"
                                        >
                                            {busy ? tr('Đang lưu...') : tr('Xác nhận từ chối')}
                                        </Button>
                                    </div>
                                </form>
                            )}
                            {step === 'confirm' && (
                                <div className="mt-5">
                                    <p className="text-sm text-gray-600">
                                        {tr(
                                            'Chọn sản phẩm đã đăng bán để gửi đúng đường dẫn cho khách hàng.',
                                        )}
                                    </p>
                                    <form
                                        className="mt-4 flex gap-2"
                                        onSubmit={(event) => {
                                            event.preventDefault();
                                            setProductPage(0);
                                            setProductId('');
                                            setSearch(keyword.trim());
                                        }}
                                    >
                                        <SearchInput
                                            label={tr('Tìm sản phẩm theo tên hoặc SKU')}
                                            placeholder={tr('Tìm tên hoặc mã SKU')}
                                            value={keyword}
                                            onChange={(value) => {
                                                setKeyword(value);
                                                setProductId('');
                                            }}
                                        />
                                        <Button variant="outline" type="submit">
                                            {tr('Tìm')}
                                        </Button>
                                    </form>
                                    <div className="mt-4 grid max-h-72 gap-2 overflow-y-auto pr-1">
                                        {loadingProducts ? (
                                            <ListSkeleton
                                                count={3}
                                                lines={1}
                                                action={false}
                                                rowClassName="flex items-center gap-3 border-b py-3"
                                            />
                                        ) : productResults.isError ? (
                                            <p role="alert" className="text-danger-strong">
                                                {tr('Không tải được danh sách sản phẩm.')}
                                            </p>
                                        ) : products.length === 0 ? (
                                            <p>{tr('Không tìm thấy sản phẩm.')}</p>
                                        ) : (
                                            products.map((product) => (
                                                <label
                                                    key={product.id}
                                                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-store-line p-3 hover:bg-store-cream has-checked:border-store-green has-checked:bg-surface-green"
                                                >
                                                    <input
                                                        type="radio"
                                                        className="size-4 shrink-0 accent-store-green"
                                                        name="product"
                                                        checked={productId === product.id}
                                                        onChange={() => setProductId(product.id)}
                                                    />
                                                    {product.imageUrl && (
                                                        <img
                                                            className="size-12 rounded-lg bg-white object-contain"
                                                            alt=""
                                                            src={product.imageUrl}
                                                        />
                                                    )}
                                                    <span className="font-semibold">
                                                        {english
                                                            ? product.nameEn || product.nameVi
                                                            : product.nameVi}{' '}
                                                        <span className="block font-mono text-xs text-gray-500">
                                                            SKU · {product.sku}
                                                        </span>
                                                    </span>
                                                </label>
                                            ))
                                        )}
                                    </div>
                                    <Pagination
                                        page={productPage}
                                        totalPages={productPages}
                                        loading={loadingProducts}
                                        onPageChange={(page) => {
                                            setProductId('');
                                            setProductPage(page);
                                        }}
                                    />
                                    <div className="mt-5 flex justify-end gap-3">
                                        <Button
                                            type="button"
                                            onClick={() => setStep('choice')}
                                            disabled={busy}
                                            variant="outline"
                                        >
                                            {tr('Quay lại')}
                                        </Button>
                                        <Button
                                            type="button"
                                            onClick={() => void respond('ADDED')}
                                            disabled={
                                                busy ||
                                                loadingProducts ||
                                                !products.some((p) => p.id === productId)
                                            }
                                            variant="primary"
                                        >
                                            {busy ? tr('Đang lưu...') : tr('Xác nhận')}
                                        </Button>
                                    </div>
                                </div>
                            )}
                            {error && (
                                <p role="alert" className="mt-4 text-sm text-red-700">
                                    {error}
                                </p>
                            )}
                        </section>
                    </dialog>,
                    document.body,
                )}
        </LogisticsPageShell>
    );
}
