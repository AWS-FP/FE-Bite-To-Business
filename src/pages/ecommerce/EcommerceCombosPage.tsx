import type { SelectedIngredient } from '@/types/ecommerce/executiveCombo';
import Button from '@/components/common/Button';
import ExecutiveListSearch from '@/components/ecommerce/ExecutiveListSearch';
import { useExecutiveListSearch } from '@/hooks/ecommerce/useExecutiveListSearch';
import { useExecutiveConfirmation } from '@/hooks/ecommerce/useExecutiveConfirmation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import PromotionImageCropper from '@/components/ecommerce/PromotionImageCropper';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Boxes, ImagePlus, Plus, Save } from 'lucide-react';
import { executiveUi } from '@/constants/ecommerce/executiveUi';
import { useExecutiveText } from '@/hooks/ecommerce/useExecutiveText';
import {
    ExecutiveBadge,
    ExecutiveFeedback,
    ExecutivePagination,
    ExecutiveSelect,
} from '@/components/ecommerce/ExecutiveControls';
import {
    ExecutiveEmpty,
    ExecutiveError,
    ExecutiveHeading,
    ExecutivePanel,
} from '@/components/ecommerce/ExecutiveUI';
import ComboIngredientPicker, {
} from '@/components/ecommerce/ComboIngredientPicker';
import { executiveComboApi } from '@/services/ecommerce/executiveComboService';
import { executiveErrorMessage } from '@/services/ecommerce/executiveError';
import type { ComboStatus, ComboWrite, ExecutiveCombo } from '@/types/ecommerce/executiveCombo';
import { ExecutiveComboSkeleton } from '@/components/ecommerce/ExecutiveSkeletons';
import { formatCurrencyVnd } from '@/constants/customer/homeData';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/router/routes';
import ExecutiveTranslatedField from '@/components/ecommerce/ExecutiveTranslatedField';
import { invalidatePublicCatalog } from '@/hooks/customer/useCatalogQuery';

const emptyForm = {
    nameVi: '',
    nameEn: '',
    descriptionVi: '',
    descriptionEn: '',
    categoryId: '',
    servingCount: '',
    listPrice: '',
    vatRate: '',
    imageUrl: '',
    cloudinaryPublicId: '',
    netWeightKg: '',
    tareWeightKg: '',
    volumeCm3: '',
    lengthCm: '',
    widthCm: '',
    heightCm: '',
    technicalContentVi: '',
    technicalContentEn: '',
    kitchenStorageContentVi: '',
    kitchenStorageContentEn: '',
    originContentVi: '',
    originContentEn: '',
};
export default function EcommerceCombosPage() {
    const confirm = useExecutiveConfirmation();
    const tr = useExecutiveText(),
        qc = useQueryClient();
    const { search, setSearch, keyword, page, setPage, pending } = useExecutiveListSearch();
    const [statusFilter, setStatusFilter] = useState('');
    const [open, setOpen] = useState(false);
    const [editId, setEditId] = useState<string | null>(null);
    const [translationSession, setTranslationSession] = useState(0);
    const [step, setStep] = useState(0);
    const steps = [tr('Thông tin chung', 'Basics'), tr('Chi tiết sản phẩm','Product details'), tr('Hình ảnh','Image'), tr('Thành phần và giá','Products & pricing')];
    const [form, setForm] = useState(emptyForm);
    const [items, setItems] = useState<SelectedIngredient[]>([]);
    const [feedback, setFeedback] = useState({ message: '', error: false });
    const editor = useRef<HTMLDivElement>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const [cropSource, setCropSource] = useState<{ url: string; name: string } | null>(null);
    const cropUrl = cropSource?.url;
    useEffect(() => {
        if (!cropUrl) return;
        return () => URL.revokeObjectURL(cropUrl);
    }, [cropUrl]);
    const list = useQuery({
        queryKey: ['ecom', 'combos', keyword, statusFilter, page],
        enabled: !pending,
        queryFn: async ({ signal }) => {
            const result = await executiveComboApi.list(page, signal, keyword || undefined, statusFilter || undefined);
            if (statusFilter && result.items.some((item) => item.status !== statusFilter)) {
                throw new Error('STATUS_FILTER_MISMATCH');
            }
            return result;
        },
    });
    const categories = useQuery({
        queryKey: ['ecom', 'combo-categories'],
        queryFn: ({ signal }) => executiveComboApi.categories(signal),
        enabled: open,
    });
    const update = (key: keyof typeof emptyForm, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));
    function message(text: string, error = false) {
        setFeedback({ message: text, error });
    }
    function showEditor() {
        setStep(0);
        setOpen(true);
        window.requestAnimationFrame(() =>
            editor.current?.scrollIntoView({
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
                    ? 'auto'
                    : 'smooth',
                block: 'start',
            }),
        );
    }
    function reset() {
        setTranslationSession((value) => value + 1);
        setEditId(null);
        setForm({ ...emptyForm });
        setItems([]);
        message('');
    }
    function refresh() {
        void qc.invalidateQueries({ queryKey: ['ecom', 'combos'] });
        void qc.invalidateQueries({ queryKey: ['ecom', 'products'] });
        void invalidatePublicCatalog();
    }
    const details = useMutation({
        mutationFn: executiveComboApi.detail,
        onSuccess: (combo) => {
            if (combo.status !== 'DRAFT') {
                message(
                    tr(
                        'Hãy chuyển combo về bản nháp trước khi sửa.',
                        'Move the combo to draft before editing.',
                    ),
                    true,
                );
                return;
            }
            setTranslationSession((value) => value + 1);
            setEditId(combo.id);
            setForm({
                nameVi: combo.nameVi,
                nameEn: combo.nameEn,
                descriptionVi: combo.descriptionVi ?? '',
                descriptionEn: combo.descriptionEn ?? '',
                categoryId: combo.categoryId,
                servingCount: combo.servingCount == null ? '' : String(combo.servingCount),
                listPrice: combo.listPrice == null ? '' : String(combo.listPrice),
                vatRate: combo.vatRate == null ? '' : String(combo.vatRate),
                imageUrl: combo.imageUrl ?? '',
                cloudinaryPublicId: combo.cloudinaryPublicId ?? '',
                netWeightKg: combo.details?.netWeightKg == null ? '' : String(combo.details.netWeightKg),
                tareWeightKg: combo.details?.tareWeightKg == null ? '' : String(combo.details.tareWeightKg),
                volumeCm3: combo.details?.volumeCm3 == null ? '' : String(combo.details.volumeCm3),
                lengthCm: combo.details?.lengthCm == null ? '' : String(combo.details.lengthCm),
                widthCm: combo.details?.widthCm == null ? '' : String(combo.details.widthCm),
                heightCm: combo.details?.heightCm == null ? '' : String(combo.details.heightCm),
                technicalContentVi: combo.details?.technicalContentVi == null ? '' : String(combo.details.technicalContentVi),
                technicalContentEn: combo.details?.technicalContentEn == null ? '' : String(combo.details.technicalContentEn),
                kitchenStorageContentVi: combo.details?.kitchenStorageContentVi == null ? '' : String(combo.details.kitchenStorageContentVi),
                kitchenStorageContentEn: combo.details?.kitchenStorageContentEn == null ? '' : String(combo.details.kitchenStorageContentEn),
                originContentVi: combo.details?.originContentVi == null ? '' : String(combo.details.originContentVi),
                originContentEn: combo.details?.originContentEn == null ? '' : String(combo.details.originContentEn),
            });
            setItems(
                (combo.items ?? []).map((item) => ({
                    ...item,
                    id: item.productId,
                    quantity: String(item.quantity),
                })),
            );
            message('');
            showEditor();
        },
        onError: (error) =>
            message(
                executiveErrorMessage(error, tr('Không tải được combo.', 'Unable to load combo.')),
                true,
            ),
    });
    const upload = useMutation({
        mutationFn: executiveComboApi.upload,
        onSuccess: (result) => {
            setForm((prev) => ({
                ...prev,
                imageUrl: result.imageUrl,
                cloudinaryPublicId: result.publicId,
            }));
            message(
                tr(
                    'Đã tải ảnh. Lưu combo để áp dụng.',
                    'Image uploaded. Save the combo to apply it.',
                ),
            );
        },
        onError: (error) =>
            message(
                executiveErrorMessage(error, tr('Không tải được ảnh.', 'Unable to upload image.')),
                true,
            ),
    });
    const save = useMutation({
        mutationFn: (payload: ComboWrite) => executiveComboApi.save(editId, payload),
        onSuccess: () => {
            setOpen(false);
            reset();
            message(tr('Đã lưu bản nháp combo.', 'Combo draft saved.'));
            setPage(0);
            refresh();
        },
        onError: (error) =>
            message(
                executiveErrorMessage(
                    error,
                    tr(
                        'Không lưu được combo. Kiểm tra danh mục, giá, VAT và số lượng.',
                        'Unable to save. Check category, price, VAT and quantities.',
                    ),
                ),
                true,
            ),
    });
    const status = useMutation({
        mutationFn: ({ id, status }: { id: string; status: ComboStatus }) =>
            executiveComboApi.status(id, status),
        onSuccess: () => {
            setOpen(false);
            reset();
            message(tr('Đã cập nhật trạng thái combo.', 'Combo status updated.'));
            refresh();
        },
        onError: (error) =>
            message(
                executiveErrorMessage(
                    error,
                    tr(
                        'Không đổi được trạng thái. Kiểm tra ảnh, giá, VAT và thành phần còn đăng bán.',
                        'Unable to change status. Check image, price, VAT and published ingredients.',
                    ),
                ),
                true,
            ),
    });
    const separatePrice =
        items.length > 0 &&
        items.every(
            (item) =>
                item.listPrice != null &&
                Number.isFinite(item.listPrice) &&
                item.quantity.trim() &&
                Number.isFinite(Number(item.quantity)) &&
                Number(item.quantity) > 0,
        )
            ? items.reduce(
                  (total, item) => total + (item.listPrice ?? 0) * Number(item.quantity),
                  0,
              )
            : null;
    const enteredPrice =
        form.listPrice.trim() &&
        Number.isFinite(Number(form.listPrice)) &&
        Number(form.listPrice) > 0
            ? Number(form.listPrice)
            : null;
    const savings =
        separatePrice != null && enteredPrice != null ? separatePrice - enteredPrice : null;
    const busy = upload.isPending || save.isPending || status.isPending || details.isPending;
    function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (busy) return;
        const invalid = e.currentTarget.querySelector<HTMLElement>(':invalid:not(fieldset)');
        if (invalid) {
            const panel = invalid.closest<HTMLElement>('[data-step]');
            if (panel) setStep(Number(panel.dataset.step));
            const formElement = e.currentTarget;
            window.requestAnimationFrame(() => formElement.reportValidity());
            return;
        }
        if (!form.categoryId || !form.nameVi.trim() || !form.nameEn.trim()) {
            setStep(0);
            message(tr('Nhập tên và chọn danh mục combo.', 'Enter names and select a category.'), true);
            return;
        }
        if (step < 3) { setStep(step+1); return; }
        const valid =
            items.length > 0 &&
            items.every((item) => {
                const q = Number(item.quantity);
                return (
                    item.status === 'PUBLISHED' &&
                    Number.isFinite(q) &&
                    q > 0 &&
                    q <= 999999999 &&
                    item.quantityStep > 0 &&
                    Math.abs(q / item.quantityStep - Math.round(q / item.quantityStep)) < 1e-7
                );
            });
        if (
            !valid ||
            !form.categoryId ||
            !form.vatRate.trim() ||
            !form.listPrice.trim() ||
            !form.nameVi.trim() ||
            !form.nameEn.trim()
        ) {
            message(
                tr(
                    'Kiểm tra thông tin và số lượng thành phần.',
                    'Check combo details and ingredient quantities.',
                ),
                true,
            );
            return;
        }
        save.mutate({
            nameVi: form.nameVi.trim(),
            nameEn: form.nameEn.trim(),
            descriptionVi: form.descriptionVi,
            descriptionEn: form.descriptionEn,
            categoryId: form.categoryId,
            servingCount: form.servingCount ? Number(form.servingCount) : null,
            listPrice: Number(form.listPrice),
            vatRate: Number(form.vatRate),
            imageUrl: form.imageUrl || null,
            cloudinaryPublicId: form.cloudinaryPublicId || null,
            details: {
                netWeightKg: form.netWeightKg.trim() === '' ? null : Number(form.netWeightKg),
                tareWeightKg: form.tareWeightKg.trim() === '' ? null : Number(form.tareWeightKg),
                volumeCm3: form.volumeCm3.trim() === '' ? null : Number(form.volumeCm3),
                lengthCm: form.lengthCm.trim() === '' ? null : Number(form.lengthCm),
                widthCm: form.widthCm.trim() === '' ? null : Number(form.widthCm),
                heightCm: form.heightCm.trim() === '' ? null : Number(form.heightCm),
                technicalContentVi: form.technicalContentVi.trim() || null,
                technicalContentEn: form.technicalContentEn.trim() || null,
                kitchenStorageContentVi: form.kitchenStorageContentVi.trim() || null,
                kitchenStorageContentEn: form.kitchenStorageContentEn.trim() || null,
                originContentVi: form.originContentVi.trim() || null,
                originContentEn: form.originContentEn.trim() || null,
            },
            items: items.map((item) => ({ productId: item.id, quantity: Number(item.quantity) })),
        });
    }
    function chooseImage(file?: File) {
        if (!file) return;
        if (
            !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
            file.size > 5 * 1024 * 1024
        ) {
            message(
                tr(
                    'Chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.',
                    'Choose JPG, PNG or WebP up to 5 MB.',
                ),
                true,
            );
            return;
        }
        setCropSource({ url: URL.createObjectURL(file), name: file.name });
    }
    function changeStatus(combo: ExecutiveCombo, next: ComboStatus) {
        if (open) return;
        void confirm(next === 'PUBLISHED'
                    ? tr(
                          'Hiển thị combo trên catalog và trang chủ?',
                          'Publish this combo to catalog and homepage?',
                      )
                    : tr('Xác nhận thay đổi trạng thái?', 'Confirm status change?'), () => status.mutateAsync({ id: combo.id, status: next }), { danger: next === 'ARCHIVED' });
    }
    const statusLabel = (value: ComboStatus) =>
        value === 'PUBLISHED'
            ? tr('Đang hiển thị', 'Published')
            : value === 'ARCHIVED'
              ? tr('Lưu trữ', 'Archived')
              : tr('Bản nháp', 'Draft');
    return (
        <div className="min-w-0 space-y-6">
            {cropSource && (
                <PromotionImageCropper key={cropSource.url} kind="combo" src={cropSource.url} originalName={cropSource.name}
                    onCancel={() => setCropSource(null)} onApply={(file) => { setCropSource(null); upload.mutate(file); }} />
            )}
            <ExecutiveHeading
                number="03"
                eyebrow="CATALOG / COMBOS"
                title={tr('Combo sản phẩm', 'Product combos')}
                description={tr(
                    'Tạo bộ nguyên liệu, chọn thành phần và quản lý hiển thị trên trang chủ.',
                    'Build ingredient bundles, select components and manage homepage visibility.',
                )}
                action={
                    <Button
                        type="button"
                        disabled={busy || open}
                        variant="secondary"
                        onClick={() => {
                            reset();
                            showEditor();
                        }}
                    >
                        <Plus size={16} />
                        {tr('Tạo combo', 'New combo')}
                    </Button>
                }
            />
            {!open && <ExecutiveFeedback message={feedback.message} error={feedback.error} />}
            {open && (
                <div ref={editor} className="scroll-mt-6">
                    <ExecutivePanel
                        title={
                            editId
                                ? tr('Sửa combo', 'Edit combo')
                                : tr('Tạo combo mới', 'Create combo')
                        }
                        caption={tr(
                            'Lưu bản nháp, sau đó xuất bản khi đã kiểm tra đầy đủ.',
                            'Save a draft, then publish after reviewing its details.',
                        )}
                    >
                        <form noValidate onSubmit={submit} className="space-y-5 p-5">
                            <fieldset disabled={busy} className="min-w-0 space-y-5 border-0 p-0">
                                <nav className="grid grid-cols-2 gap-3 rounded-xl border-2 border-black bg-white p-5 lg:grid-cols-4">
                        {steps.map((label,index) => <button key={label} type="button" aria-current={step===index ? 'step' : undefined}
                            className="flex items-center gap-3 rounded-lg border border-store-line px-3 py-3 text-left text-xs font-semibold hover:bg-store-cream aria-[current=step]:border-black aria-[current=step]:bg-store-yellow"
                            onClick={() => setStep(index)}>
                            <span className={`grid size-8 shrink-0 place-items-center rounded-full border border-black text-xs font-bold ${index<step?'bg-store-green text-white':'bg-white'}`}>{index<step ? '✓' : '0'+(index+1)}</span>{label}
                        </button>)}
                    </nav>
                    <div data-step="0" hidden={step!==0}>
                    <div className="grid min-w-0 gap-4 md:grid-cols-2">
                                    {(['nameVi', 'nameEn'] as const).map((key) => (
                                        <ExecutiveTranslatedField key={key}
                                            label={key === 'nameVi' ? tr('Tên tiếng Việt', 'Vietnamese name') : tr('Tên tiếng Anh', 'English name')}
                                            value={form[key]} source={form[key === 'nameVi' ? 'nameEn' : 'nameVi']}
                                            sourceLanguage={key === 'nameVi' ? 'en' : 'vi'} field="NAME" limit={200}
                                            session={`${editId ?? 'new'}:${translationSession}:name`} required disabled={busy} onChange={(value) => update(key, value)} />
                                    ))}
                                    <ExecutiveSelect
                                        label={tr('Danh mục', 'Category')}
                                        value={form.categoryId}
                                        onValueChange={(value) => update('categoryId', value)}
                                        disabled={
                                            busy || categories.isPending || categories.isError
                                        }
                                        searchable
                                        searchPlaceholder={tr('Tìm danh mục', 'Search categories')}
                                        emptyMessage={tr('Không có danh mục', 'No categories')}
                                    >
                                        <option value="">
                                            {tr('Chọn danh mục', 'Choose category')}
                                        </option>
                                        {categories.data?.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {tr(c.nameVi, c.nameEn)}
                                            </option>
                                        ))}
                                    </ExecutiveSelect>
                                    {categories.isError && (
                                        <ExecutiveError
                                            message={tr(
                                                'Không tải được danh mục.',
                                                'Unable to load categories.',
                                            )}
                                            retry={() => void categories.refetch()}
                                        />
                                    )}
                                    <label className="text-xs font-bold">
                                        {tr('Giá combo (VND)', 'Combo price (VND)')}
                                        <input
                                            type="number"
                                            required
                                            min={1}
                                            max={99999999999999}
                                            step={1}
                                            value={form.listPrice}
                                            onChange={(e) => update('listPrice', e.target.value)}
                                            className={`${executiveUi.input} mt-2`}
                                        />
                                    </label>
                                    <label className="text-xs font-bold">
                                        VAT (%)
                                        <input
                                            type="number"
                                            required
                                            min={0}
                                            max={100}
                                            step={0.01}
                                            value={form.vatRate}
                                            onChange={(e) => update('vatRate', e.target.value)}
                                            className={`${executiveUi.input} mt-2`}
                                        />
                                    </label>
                                    <label className="text-xs font-bold">
                                        {tr('Số suất (không bắt buộc)', 'Servings (optional)')}
                                        <input
                                            type="number"
                                            min={1}
                                            max={2147483647}
                                            step={1}
                                            value={form.servingCount}
                                            onChange={(e) => update('servingCount', e.target.value)}
                                            className={`${executiveUi.input} mt-2`}
                                        />
                                    </label>
                                    <div className="text-xs text-store-muted md:col-span-2">
                                        {tr(
                                            'Đơn vị: COMBO · MOQ: 1 · Bước: 1',
                                            'Unit: COMBO · MOQ: 1 · Step: 1',
                                        )}
                                    </div>
                                    {(['descriptionVi', 'descriptionEn'] as const).map((key) => (
                                        <ExecutiveTranslatedField key={key}
                                            label={key === 'descriptionVi' ? tr('Mô tả tiếng Việt', 'Vietnamese description') : tr('Mô tả tiếng Anh', 'English description')}
                                            value={form[key]} source={form[key === 'descriptionVi' ? 'descriptionEn' : 'descriptionVi']}
                                            sourceLanguage={key === 'descriptionVi' ? 'en' : 'vi'} field="DESCRIPTION" limit={5000}
                                            session={`${editId ?? 'new'}:${translationSession}:description`} multiline disabled={busy} onChange={(value) => update(key, value)} />
                                    ))}
                                </div>
                                </div>
                    <div data-step="1" hidden={step!==1}>
                    <section className="space-y-4 rounded-xl border border-store-green/20 p-4">
                                    <h3 className="font-bold text-store-dark">{tr('Thông tin kỹ thuật và nguồn gốc', 'Technical and sourcing details')}</h3>
                                    <p className="text-xs text-store-muted">{tr('Chỉ nhập thông tin đã xác nhận; để trống nếu chưa biết.', 'Enter verified information only; leave unknown values blank.')}</p>
                                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {([
                                            ['netWeightKg', 'Khối lượng tịnh (kg)', 'Net weight (kg)', '0.001', '0.001', '999999999.999'],
                                            ['tareWeightKg', 'Khối lượng bao bì (kg)', 'Packaging weight (kg)', '0', '0.001', '999999999.999'],
                                            ['lengthCm', 'Chiều dài (cm)', 'Length (cm)', '0.01', '0.01', '99999999.99'],
                                            ['widthCm', 'Chiều rộng (cm)', 'Width (cm)', '0.01', '0.01', '99999999.99'],
                                            ['heightCm', 'Chiều cao (cm)', 'Height (cm)', '0.01', '0.01', '99999999.99'],
                                            ['volumeCm3', 'Thể tích (cm³)', 'Volume (cm³)', '0.01', '0.01', '999999999999.99'],
                                        ] as const).map(([key, vi, en, min, step, max]) => (
                                            <label key={key} className="text-xs font-bold">
                                                {tr(vi, en)}
                                                <input type="number" min={min} max={max} step={step} value={form[key]}
                                                    onChange={(e) => update(key, e.target.value)} className={`${executiveUi.input} mt-2`} />
                                            </label>
                                        ))}
                                    </div>
                                    <div className="grid items-start gap-4 md:grid-cols-2">
                                        {([
                                            ['technicalContentVi', 'technicalContentEn', 'Thông tin kỹ thuật', 'Technical information', 'TECHNICAL'],
                                            ['kitchenStorageContentVi', 'kitchenStorageContentEn', 'Bảo quản và sử dụng', 'Storage and preparation', 'STORAGE'],
                                            ['originContentVi', 'originContentEn', 'Xuất xứ thành phần', 'Ingredient origins', 'ORIGIN_DETAIL'],
                                        ] as const).map(([viKey, enKey, vi, en, field]) => (
                                            <div key={viKey} className="grid min-w-0 items-start gap-4 md:col-span-2 md:grid-cols-2">
                                                <ExecutiveTranslatedField label={`${tr(vi, en)} (VI)`} value={form[viKey]}
                                                    source={form[enKey]} sourceLanguage="en" field={field} limit={2000}
                                                    session={`${editId ?? 'new'}:${translationSession}:${viKey}`} multiline disabled={busy} onChange={(value) => update(viKey, value)} />
                                                <ExecutiveTranslatedField label={`${tr(vi, en)} (EN)`} value={form[enKey]}
                                                    source={form[viKey]} sourceLanguage="vi" field={field} limit={2000}
                                                    session={`${editId ?? 'new'}:${translationSession}:${enKey}`} multiline disabled={busy} onChange={(value) => update(enKey, value)} />
                                            </div>
                                        ))}
                                    </div>
                                </section>
                                </div>
                    <div data-step="2" hidden={step!==2}>
                    <div className="grid items-start gap-4 rounded-xl border border-[#d9e5dc] p-4 sm:grid-cols-[240px_minmax(0,1fr)]">
                                    <div className="grid aspect-video w-full place-items-center overflow-hidden rounded-xl bg-store-cream">
                                        {form.imageUrl ? (
                                            <img
                                                src={form.imageUrl}
                                                alt=""
                                                className="h-full w-full object-contain"
                                            />
                                        ) : (
                                            <ImagePlus size={30} className="text-store-sage" />
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="font-bold">
                                            {tr('Ảnh combo', 'Combo image')}
                                        </h3>
                                        <p className="text-xs text-store-muted">
                                            {tr(
                                                'Khuyến nghị 1600 × 900 px (16:9), JPG/PNG/WebP, tối đa 5 MB.',
                                                'Recommended 1600 × 900 px (16:9), JPG/PNG/WebP, max 5 MB.',
                                            )}
                                        </p>
                                        <input
                                            ref={fileInput}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            onChange={(e) => {
                                                chooseImage(e.target.files?.[0]);
                                                e.target.value = '';
                                            }}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={busy}
                                            onClick={() => fileInput.current?.click()}
                                        >
                                            <ImagePlus size={16} />
                                            {tr('Chọn ảnh', 'Choose image')}
                                        </Button>
                                        {form.imageUrl && (
                                            <Button
                                                type="button"
                                                variant="outline" className="ml-2"
                                                onClick={() =>
                                                    setForm((prev) => ({
                                                        ...prev,
                                                        imageUrl: '',
                                                        cloudinaryPublicId: '',
                                                    }))
                                                }
                                            >
                                                {tr('Bỏ ảnh', 'Remove image')}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                                </div>
                    <div data-step="3" className="space-y-5" hidden={step!==3}>
                    <ComboIngredientPicker
                                    items={items}
                                    onChange={setItems}
                                    disabled={busy}
                                />
                                <section className="rounded-xl border border-store-green/20 bg-[#f0f5f1] p-4">
                                    <h3 className="m-0 text-sm font-bold text-store-dark">
                                        {tr('So sánh giá', 'Price comparison')} · {tr(form.nameVi, form.nameEn)}
                                <button type="button" className="ml-3 text-xs text-store-green underline" onClick={()=>setStep(0)}>
                                    {tr('Sửa giá combo','Edit combo price')}
                                </button>
                                    </h3>
                                    <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                        <div>
                                            <p className="m-0 text-xs text-store-muted">
                                                {tr(
                                                    'Mua riêng (tham chiếu)',
                                                    'Separate list price',
                                                )}
                                            </p>
                                            <p className="m-0 font-bold tabular-nums">
                                                {separatePrice == null
                                                    ? '—'
                                                    : formatCurrencyVnd(separatePrice)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="m-0 text-xs text-store-muted">
                                                {tr('Giá combo', 'Combo price')}
                                            </p>
                                            <p className="m-0 font-bold tabular-nums">
                                                {enteredPrice == null
                                                    ? '—'
                                                    : formatCurrencyVnd(enteredPrice)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="m-0 text-xs text-store-muted">
                                                {savings != null && savings < 0
                                                    ? tr('Cao hơn', 'Higher by')
                                                    : tr('Tiết kiệm', 'Savings')}
                                            </p>
                                            <p
                                                className={`m-0 font-bold tabular-nums ${savings != null && savings < 0 ? 'text-amber-800' : 'text-store-green'}`}
                                            >
                                                {savings == null
                                                    ? '—'
                                                    : formatCurrencyVnd(Math.abs(savings))}
                                        {savings != null && separatePrice != null && separatePrice > 0 && (
                                            <span className="ml-2 text-sm">({(100*Math.abs(savings)/separatePrice).toFixed(1)}%)</span>
                                        )}
                                            </p>
                                        </div>
                                    </div>
                                    <p className="mb-0 mt-3 text-xs text-store-muted">
                                        {tr(
                                            'Tham chiếu theo tổng giá niêm yết thành phần, chưa gồm VAT, giao hàng, ưu đãi và MOQ mua riêng. Không tự thay đổi giá combo.',
                                            'Reference uses component list prices before VAT, shipping, promotions and standalone MOQ. The combo price is not changed automatically.',
                                        )}
                                    </p>
                                    {savings != null && savings < 0 && (
                                        <p className="mb-0 mt-2 text-xs font-semibold text-amber-800">
                                            {tr(
                                                'Giá combo cao hơn giá tham chiếu mua riêng.',
                                                'Combo price exceeds the separate list price reference.',
                                            )}
                                        </p>
                                    )}
                                    {separatePrice == null && (
                                        <p className="mb-0 mt-2 text-xs text-store-muted">
                                            {tr(
                                                'Chọn thành phần có giá và số lượng hợp lệ để so sánh.',
                                                'Select priced ingredients with valid quantities to compare.',
                                            )}
                                        </p>
                                    )}
                                </section>
                                </div>
                                {feedback.message && (
                                    <ExecutiveFeedback
                                        message={feedback.message}
                                        error={feedback.error}
                                    />
                                )}
                                <div className="flex flex-wrap justify-end gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setOpen(false);
                                            reset();
                                        }}
                                    >
                                        {tr('Hủy', 'Cancel')}
                                    </Button>
                                    {step>0 && <Button type="button" variant="outline" onClick={()=>setStep(step-1)}>{tr('Quay lại','Back')}</Button>}
                        {step<3 ? <Button type="button" key="next" variant="secondary" onClick={()=>setStep(step+1)}>{tr('Tiếp tục','Next')}</Button> : <Button
                                        type="submit"
                                        disabled={!items.length || busy}
                                        variant="secondary"
                                    >
                                        <Save size={16} />
                                        {tr('Lưu bản nháp', 'Save draft')}
                                    </Button>}
                                </div>
                            </fieldset>
                        </form>
                    </ExecutivePanel>
                </div>
            )}
            <ExecutivePanel title={tr('Danh sách combo', 'Combo list')}
                caption={!pending && list.data ? `${list.data.total} ${tr('combo', 'combos')}` : ''}>
                <div className="flex flex-col gap-3 p-5 sm:flex-row">
                    <ExecutiveListSearch value={search} onChange={setSearch}
                        label={tr('Tìm combo', 'Search combos')}
                        placeholder={tr('Tìm theo tên combo (VI/EN) hoặc SKU...', 'Search combo name (VI/EN) or SKU...')} />
                    <div className="w-full sm:w-[240px] sm:shrink-0">
                        <ExecutiveSelect
                            ariaLabel={tr('Trạng thái', 'Status')}
                            value={statusFilter}
                            onValueChange={(value) => {
                                setStatusFilter(value);
                                setPage(0);
                            }}
                        >
                            <option value="">{tr('Tất cả trạng thái', 'All statuses')}</option>
                            <option value="DRAFT">{statusLabel('DRAFT')}</option>
                            <option value="PUBLISHED">{statusLabel('PUBLISHED')}</option>
                            <option value="ARCHIVED">{statusLabel('ARCHIVED')}</option>
                        </ExecutiveSelect>
                    </div>
                </div>
                {pending || list.isPending ? (
                    <ExecutiveComboSkeleton />
                ) : list.isError ? (
                    <ExecutiveError
                        message={list.error instanceof Error && list.error.message === 'STATUS_FILTER_MISMATCH'
                            ? tr('Máy chủ trả dữ liệu không đúng bộ lọc. Kiểm tra phiên bản Backend rồi thử lại.', 'The server returned data outside the selected filter. Check the backend version and retry.')
                            : tr('Không tải được danh sách.', 'Unable to load combos.')}
                        retry={() => void list.refetch()}
                    />
                ) : !list.data?.items.length ? (
                    <ExecutiveEmpty
                        title={keyword || statusFilter ? tr('Không tìm thấy combo phù hợp', 'No matching combos') : tr('Chưa có combo', 'No combos')}
                        description={keyword || statusFilter ? tr('Thử từ khóa hoặc bộ lọc khác.', 'Try another keyword or filter.') : tr('Tạo combo mới để bắt đầu.', 'Create your first combo.')}
                        icon={<Boxes size={26} />}
                    />
                ) : (
                    <div className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
                        {list.data.items.map((combo) => (
                            <article
                                key={combo.id}
                                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#d9e5dc] bg-white"
                            >
                                <div className="grid aspect-video place-items-center overflow-hidden bg-store-cream">
                                    {combo.imageUrl ? (
                                        <img
                                            src={combo.imageUrl}
                                            alt=""
                                            className="h-full w-full object-contain"
                                            loading="lazy"
                                        />
                                    ) : (
                                        <Boxes size={30} />
                                    )}
                                </div>
                                <div className="flex flex-1 flex-col gap-2 p-4">
                                    <ExecutiveBadge status={combo.status} label={statusLabel(combo.status)} />
                                    <h3
                                        className="line-clamp-2 min-h-12 break-words font-bold text-store-dark"
                                        title={tr(combo.nameVi, combo.nameEn)}
                                    >
                                        {tr(combo.nameVi, combo.nameEn)}
                                    </h3>
                                    <p className="break-all text-xs text-store-muted">
                                        {combo.sku} · {combo.itemCount}{' '}
                                        {tr('thành phần', 'ingredients')}
                                    </p>
                                    <strong className="text-store-dark">
                                        {combo.listPrice == null
                                            ? '—'
                                            : formatCurrencyVnd(combo.listPrice)}
                                    </strong>
                                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                                        <Link to={`${ROUTES.ECOMMERCE_PRODUCTS}?q=${encodeURIComponent(combo.sku)}`} className={executiveUi.secondary}>
                                            {tr('Giá sale & giá sỉ', 'Sale price & wholesale tiers')}
                                        </Link>
                                        {combo.status === 'DRAFT' && (
                                            <>
                                                <Button
                                                    type="button"
                                                    disabled={busy || open}
                                                    variant="outline"
                                                    onClick={() => details.mutate(combo.id)}
                                                >
                                                    {tr('Sửa', 'Edit')}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    disabled={busy || open}
                                                    variant="secondary"
                                                    onClick={() => changeStatus(combo, 'PUBLISHED')}
                                                >
                                                    {tr('Xuất bản', 'Publish')}
                                                </Button>
                                            </>
                                        )}
                                        {combo.status !== 'DRAFT' && (
                                            <Button
                                                type="button"
                                                disabled={busy || open}
                                                variant="outline"
                                                onClick={() => changeStatus(combo, 'DRAFT')}
                                            >
                                                {tr('Về bản nháp', 'Move to draft')}
                                            </Button>
                                        )}
                                        {combo.status !== 'ARCHIVED' && (
                                            <Button
                                                type="button"
                                                disabled={busy || open}
                                                variant="outline"
                                                onClick={() => changeStatus(combo, 'ARCHIVED')}
                                            >
                                                {tr('Lưu trữ', 'Archive')}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
                {!pending && list.data && (
                    <ExecutivePagination
                        page={page}
                        loading={list.isFetching}
                        totalPages={list.data.totalPages}
                        onChange={setPage}
                        tr={tr}
                    />
                )}
            </ExecutivePanel>
        </div>
    );
}
