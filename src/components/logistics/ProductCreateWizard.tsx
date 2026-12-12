import Button from '@/components/common/Button';
import Select from '@/components/common/Select';
import { LogisticsPageHeader } from '@/components/logistics/LogisticsPageShell';
import { useLogisticsText } from '@/hooks/logistics/useLogisticsText';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useBlocker, useBeforeUnload } from 'react-router-dom';
import ConfirmModal from '@/components/common/ConfirmModal';
import type { WarehouseProductDetail } from '@/types/logistics/warehouseProduct';
import { SHELF_LIFE_UNITS, shelfLifeText, shelfLifeUnitLabel, warehouseProductValues, writeSellingSpec, writeStorage } from '@/utils/logistics/warehouseProductForm';
import type { ShelfLifeUnit } from '@/types/logistics/warehouseProduct';
import { invalidateChangedProduct } from '@/hooks/customer/useCatalogQuery';
import {
    ArrowLeft,
    ArrowRight,
    Check,
    ImagePlus,
    Loader2,
    PackagePlus,
    Sparkles,
} from 'lucide-react';
import { suggestTranslation, translationErrorKey } from '@/services/logistics/translationService';
import { getHomeCategories } from '@/services/customer/homeService';
import type { HomeCategory } from '@/types/customer/home';
import { getCatalogBrands } from '@/services/customer/catalogReadService';
import type { WarehouseProductRequest } from '@/types/logistics/logistics';
import { http } from '@/services/axiosClient';
import axios from 'axios';
import PageNav from '@/components/common/PageNav';
import PromotionImageCropper from '@/components/ecommerce/PromotionImageCropper';
import LogisticsRemoveButton from './LogisticsRemoveButton';
import BilingualNutritionEditor from './BilingualNutritionEditor';
import type { NutritionRow } from '@/types/logistics/warehouseProduct';
import { getCountries, getDistributors } from '@/services/logistics/productSourceService';
import {
    bilingual,
    countWords,
    fitsDigits,
    FREE_TEXT_FIELDS,
    inputClass,
    MAX_TEXT_WORDS,
    requiredLabel,
    roundVolume,
    SELLING_SPEC_LABEL,
    volumeFromDimensions,
} from '@/utils/logistics/productCreateForm';
import type { Lang, Suggestion } from '@/utils/logistics/productCreateForm';

type Props = {
    request?: WarehouseProductRequest;
    product?: WarehouseProductDetail;
    onEdit?: () => void;
    onCreateMode?: () => void;
    onClose: () => void;
    onCreated?: (product: { id: string; sku: string }) => void;
};

export default function ProductCreateWizard({ request, product, onEdit, onCreateMode, onClose, onCreated }: Props) {
    const editing = !!product;
    const [publicationChanged, setPublicationChanged] = useState(false);
    const editLocked = editing && (product.status !== 'DRAFT' || publicationChanged);
    const queryClient = useQueryClient();
    const { tr, english } = useLogisticsText();
    const staffLang: Lang = english ? 'en' : 'vi';
    const steps = [
        tr('Thông tin cơ bản'),
        tr('Chi tiết sản phẩm'),
        tr('Giá & bán hàng'),
        tr('Xem lại'),
    ];
    const [step, setStep] = useState(0);
    const [values, setValues] = useState<Record<string, string>>(() => product ? warehouseProductValues(product) : ({
        nameVi: request?.productName.replace(/^Yêu cầu quy cách mới:\s*/i, '').trim() || '',
    }));
    const { data: categories = [], isError: categoryError } = useQuery({
        queryKey: ['ecom', 'categories'], queryFn: ({ signal }) => getHomeCategories(signal), staleTime: 60_000, enabled: !editLocked,
    });
    const { data: brands = [], isError: brandError } = useQuery({
        queryKey: ['ecom', 'brands'], queryFn: ({ signal }) => getCatalogBrands(signal), staleTime: 60_000, enabled: !editLocked,
    });
    const { data: distributors = [], isError: distributorError } = useQuery({
        queryKey: ['logistics', 'product-distributors'], queryFn: ({ signal }) => getDistributors(signal), staleTime: 60_000, enabled: !editLocked,
    });
    const { data: countries = [], isError: countriesError } = useQuery({
        queryKey: ['logistics', 'countries'], queryFn: ({ signal }) => getCountries(signal), staleTime: 60 * 60_000, enabled: !editLocked,
    });
    const catalogError = categoryError || brandError || distributorError;
    const [image, setImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState(product?.imageUrl ?? '');
    const [cropSource, setCropSource] = useState<{ url: string; name: string } | null>(null);
    const cropUrl = cropSource?.url;
    useEffect(() => {
        if (cropUrl) return () => URL.revokeObjectURL(cropUrl);
    }, [cropUrl]);
    const [tierInputs, setTiers] = useState<
        { min: string; max: string; price: string; unlimited: boolean }[]
    >(() => product?.tiers.map(t => ({ min: String(t.min), max: t.max == null ? '' : String(t.max), price: String(t.price), unlimited: t.max == null })) ?? []);
    const tiers = tierInputs.map((tier, index) => index ? tier : { ...tier, min: values.minOrder || '' });
    const [addingBrand, setAddingBrand] = useState(false);
    const [brandName, setBrandName] = useState('');
    const [pendingHelper, setPendingHelper] = useState('');
    const [suggestedSku, setSuggestedSku] = useState<{sku:string; rule:string} | null>(null);
    async function addBrand() {
        if (!brandName.trim() || pendingHelper) return;
        setPendingHelper('brand');
        setError('');
        try {
            const result = await http.post('/api/logistics/products/brands', { name: brandName.trim() });
            const id = result.data.data.id;
            await queryClient.invalidateQueries({ queryKey: ['ecom','brands'] });
            setValues(prev => ({ ...prev, brand: id }));
            setAddingBrand(false);
            setBrandName('');
        } catch {
            setError(english ? 'Could not add brand.' : 'Không thể thêm thương hiệu.');
        } finally { setPendingHelper(''); }
    }
    async function suggestSku() {
        setPendingHelper('sku');
        setSuggestedSku(null);
        setError('');
        try {
            const response = await http.post('/api/logistics/products/suggest-sku', {
                name: values.nameVi?.trim() || values.nameEn?.trim(),
                brand: brands.find(b => b.id === values.brand)?.name,
                category: categoryName(categories), origin: values.origin, unit: values.unit,
                spec: values.sellingSpecVi || values.specVi || values.sellingSpecEn || values.specEn,
            });
            setSuggestedSku(response.data.data);
        } catch {
            setError(english ? 'AI unavailable. Enter a SKU manually.' : 'Chưa lấy được gợi ý AI. Bạn có thể nhập SKU thủ công.');
        } finally { setPendingHelper(''); }
    }
    // Bảng dinh dưỡng (bắt buộc): lượng tham chiếu + các dòng VI/EN đồng bộ.
    const [nutrition, setNutrition] = useState<{ basis: string; rows: NutritionRow[] }>(() => ({
        basis: product ? product.nutritionBasis ?? '' : '100g',
        rows: product?.nutritionFacts.length ? product.nutritionFacts.map(f => ({ vi: f.nutrient, en: f.nutrientEn ?? '', amount: f.amount })) : [{ vi: '', en: '', amount: '' }],
    }));
    // Dịch tên thành phần dinh dưỡng sang ngôn ngữ còn lại bằng AI.
    const [nutritionTranslation, setNutritionTranslation] = useState<{
        target: Lang;
        status: 'loading' | 'error';
        error?: string;
    } | null>(null);
    const nutritionTranslationRequest = useRef<AbortController | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [created, setCreated] = useState<{ id: string; sku: string } | null>(null);
    const submitting = useRef(false);
    const [initialForm] = useState(() => JSON.stringify({ values, tiers, nutrition }));
    const [initialValues] = useState(() => ({ ...values }));
    const [initialNutrition] = useState(() => JSON.stringify(nutrition));
    const nutritionChanged = JSON.stringify(nutrition) !== initialNutrition;
    const missing = (key: string) => !values[key]?.trim() && (!editing || !!initialValues[key]?.trim());
    const hasValue = (key: string) => !!values[key]?.trim();
    const allowExit = useRef(false);
    const dirty = !created && (image !== null || JSON.stringify({ values, tiers, nutrition }) !== initialForm);
    const blocker = useBlocker(() => (dirty || busy) && !allowExit.current);
    const [exitAction, setExitAction] = useState<(() => void) | null>(null);
    useBeforeUnload(event => {
        if (dirty || busy) { event.preventDefault(); event.returnValue = ''; }
    });
    function askExit(action: () => void) {
        if (busy || submitting.current) return;
        if (dirty) setExitAction(() => action);
        else action();
    }
    function confirmExit() {
        if (blocker.state === 'blocked') { blocker.proceed(); return; }
        const action = exitAction;
        setExitAction(null);
        allowExit.current = true;
        action?.();
        allowExit.current = false;
    }
    const [suggestions, setSuggestions] = useState<Record<string, Suggestion>>({});
    const suggestionRequests = useRef<Record<string, AbortController>>({});

    useEffect(() => {
        const pending = suggestionRequests.current;
        const nutritionRequest = nutritionTranslationRequest;
        return () => {
            Object.values(pending).forEach((controller) => controller.abort());
            nutritionRequest.current?.abort();
        };
    }, []);

    const translationError = (err: unknown): string => tr(translationErrorKey(err));

    /** Hủy gợi ý dịch đang chờ/đang hiện cho một ô (bỏ qua, nguồn đã đổi, hoặc đã dùng). */
    function dropSuggestion(targetKey: string) {
        suggestionRequests.current[targetKey]?.abort();
        delete suggestionRequests.current[targetKey];
        setSuggestions((current) => {
            const next = { ...current };
            delete next[targetKey];
            return next;
        });
    }

    /**
     * Gọi /api/ai/translate (Bedrock) để gợi ý nội dung cho ô `targetKey` từ ô cùng cặp ở ngôn ngữ kia.
     * Request cũ bị hủy khi có request mới; kết quả chỉ hiện dưới ô, không tự ghi vào form.
     */
    async function requestSuggestion(targetKey: string) {
        const info = bilingual[targetKey];
        const sourceText = values[info.counterpart]?.trim();
        if (!sourceText || suggestionRequests.current[targetKey]) return;
        const controller = new AbortController();
        suggestionRequests.current[targetKey] = controller;
        setSuggestions((current) => ({
            ...current,
            [targetKey]: { status: 'loading', sourceText },
        }));
        try {
            const text = await suggestTranslation(
                sourceText,
                bilingual[info.counterpart].lang,
                info.field,
                controller.signal,
            );
            if (controller.signal.aborted) return;
            setSuggestions((current) => ({
                ...current,
                [targetKey]: { status: 'ready', sourceText, text },
            }));
        } catch (err) {
            if (controller.signal.aborted || axios.isCancel(err)) return;
            const message = translationError(err);
            setSuggestions((current) => ({
                ...current,
                [targetKey]: { status: 'error', sourceText, error: message },
            }));
        } finally {
            if (suggestionRequests.current[targetKey] === controller)
                delete suggestionRequests.current[targetKey];
        }
    }

    // Dịch tên các thành phần dinh dưỡng từ bảng kia sang `target` (một lần gọi cho cả bảng).
    async function translateNutrition(target: Lang) {
        const source: Lang = target === 'en' ? 'vi' : 'en';
        const names = nutrition.rows.map((row) => row[source].trim());
        if (!names.some(Boolean)) return;
        if (nutritionTranslationRequest.current) return;
        const controller = new AbortController();
        nutritionTranslationRequest.current = controller;
        setNutritionTranslation({ target, status: 'loading' });
        try {
            const text = await suggestTranslation(
                names.join(' | '),
                source,
                'TECHNICAL',
                controller.signal,
            );
            if (controller.signal.aborted || nutritionTranslationRequest.current !== controller) return;
            const translated = text.split('|').map((name) => name.trim());
            if (translated.length !== names.length) {
                setNutritionTranslation({
                    target,
                    status: 'error',
                    error: tr(translationErrorKey(null)),
                });
                return;
            }
            setNutrition((current) => ({
                ...current,
                rows: current.rows.map((row, i) =>
                    names[i] ? { ...row, [target]: translated[i] } : row,
                ),
            }));
            setNutritionTranslation(null);
        } catch (err) {
            if (controller.signal.aborted || axios.isCancel(err)) return;
            setNutritionTranslation({ target, status: 'error', error: translationError(err) });
        } finally {
            if (nutritionTranslationRequest.current === controller)
                nutritionTranslationRequest.current = null;
        }
    }

    // Use the manually entered/explicitly translated selling spec; no AI request on Save.
    function sellingSpecTexts(): Record<Lang, string | null> {
        const vi = values.sellingSpecVi?.trim() || values.sellingSpecEn?.trim() || '';
        const en = values.sellingSpecEn?.trim() || values.sellingSpecVi?.trim() || '';
        return {
            vi: editing && values.sellingSpecVi === initialValues.sellingSpecVi ? product.technicalVi : writeSellingSpec(product?.technicalVi, SELLING_SPEC_LABEL.vi, vi),
            en: editing && values.sellingSpecEn === initialValues.sellingSpecEn ? product.technicalEn : writeSellingSpec(product?.technicalEn, SELLING_SPEC_LABEL.en, en),
        };
    }

    /** Nhân viên bấm "Dùng gợi ý": điền bản dịch vào ô, vẫn sửa được trước khi tạo sản phẩm. */
    function acceptSuggestion(targetKey: string) {
        const text = suggestions[targetKey]?.text;
        if (!text) return;
        setValues((current) => ({ ...current, [targetKey]: text }));
        dropSuggestion(targetKey);
    }

    function storageText(lang: Lang) {
        const suffix = lang === 'vi' ? 'Vi' : 'En';
        const key = `storage${suffix}`;
        if (product && values[key] === initialValues[key] && !shelfLifeChanged())
            return lang === 'vi' ? product.storageVi : product.storageEn;
        return writeStorage(values[key], shelfLifeLine(lang), lang);
    }

    function shelfLifeChanged() {
        return ['shelfLifeValue', 'shelfLifeUnit'].some(key => (values[key] ?? '') !== (initialValues[key] ?? ''));
    }

    // Dòng "Hạn sử dụng: …" sinh từ số + đơn vị. Hạn cũ dạng chữ không đọc được thì giữ nguyên khi chưa sửa.
    function shelfLifeLine(lang: Lang) {
        const amount = Number(values.shelfLifeValue);
        if (values.shelfLifeValue?.trim() && Number.isInteger(amount) && amount > 0)
            return shelfLifeText(amount, (values.shelfLifeUnit || 'MONTH') as ShelfLifeUnit, lang);
        return shelfLifeChanged() ? '' : values[lang === 'vi' ? 'shelfLifeVi' : 'shelfLifeEn'];
    }

    function validate(index: number): string {
        if ((FREE_TEXT_FIELDS[index] ?? []).some((key) => (!editing || values[key] !== initialValues[key]) && countWords(values[key]) > MAX_TEXT_WORDS))
            return tr('Mỗi ô mô tả, ghi chú hoặc bảo quản tối đa 150 chữ.');
        if (index === 0) {
            if (['nameVi','nameEn','category','origin','distributor','brand','descriptionVi','descriptionEn'].some(missing))
                return tr(
                    english ? 'Enter names, category, brand, origin, distributor and both descriptions.' : 'Vui lòng nhập tên, danh mục, thương hiệu, xuất xứ, nhà phân phối và mô tả (tiếng Việt và tiếng Anh).',
                );
            if (
                values.nameVi.trim().length > 200 ||
                values.nameEn.trim().length > 200 ||
                (values.sku?.trim().length ?? 0) > 60
            )
                return tr('Tên sản phẩm tối đa 200 ký tự và SKU tối đa 60 ký tự.');
            if (
                image &&
                (image.size > 5 * 1024 * 1024 ||
                    !['image/jpeg', 'image/png', 'image/webp'].includes(image.type))
            )
                return tr('Ảnh phải là JPG, PNG hoặc WebP và không vượt quá 5 MB.');
        }
        if (index === 1) {
            if (!hasValue('sku')) return english ? 'Enter or generate a SKU.' : 'Vui lòng nhập hoặc tạo mã SKU.';
            const shelfAmount = Number(values.shelfLifeValue);
            if (values.shelfLifeValue?.trim() && (!Number.isInteger(shelfAmount) || shelfAmount < 1 || shelfAmount > 3650))
                return tr('Hạn sử dụng phải là số nguyên từ 1 đến 3650.');
            for (const lang of ['vi', 'en'] as const) {
                const text = storageText(lang);
                const old = lang === 'vi' ? product?.storageVi : product?.storageEn;
                if ((!editing || text !== old) && countWords(text ?? '') > MAX_TEXT_WORDS)
                    return tr('Mỗi ô mô tả, ghi chú hoặc bảo quản tối đa 150 chữ.');
            }
            // Bước "Chi tiết sản phẩm": mọi thông tin đều bắt buộc.
            const required = [
                'specVi',
                'specEn',
                'unit',
                'minOrder',
                staffLang === 'vi' ? 'sellingSpecVi' : 'sellingSpecEn',
                'netWeight',
                'tareWeight',
                'length',
                'width',
                'height',
                'volume',
                'storageVi',
                'storageEn',
                'vat',
            ];
            if (required.some(missing))
                return tr('Vui lòng nhập đủ mọi thông tin ở bước Chi tiết sản phẩm.');
            for (const key of ['netWeight', 'volume', 'length', 'width', 'height', 'minOrder']) {
                if ((!editing || hasValue(key)) && (!Number.isFinite(Number(values[key])) || Number(values[key]) <= 0))
                    return tr(
                        'Khối lượng, kích thước, thể tích và số lượng tối thiểu phải lớn hơn 0.',
                    );
            }
            if (!Number.isFinite(Number(values.tareWeight)) || Number(values.tareWeight) < 0)
                return tr('Khối lượng bao bì không được âm.');
            // Cùng giới hạn @Digits của CreateWarehouseProductRequest để báo lỗi ngay trên form, không đợi BE trả 400.
            const volume = roundVolume(values.volume);
            if ((!editing || hasValue('volume')) && (volume <= 0 || volume >= 1_000_000_000_000))
                return tr('Thể tích tính bằng cm³ và phải lớn hơn 0. Ví dụ chai 500ml khoảng 500 cm³.');
            if (['netWeight','tareWeight'].some(key => (!editing || hasValue(key)) && !fitsDigits(values[key], 9, 3)))
                return tr('Khối lượng tính bằng kg, tối đa 3 chữ số thập phân.');
            if (['length', 'width', 'height'].some((key) => (!editing || hasValue(key)) && !fitsDigits(values[key], 8, 2)))
                return tr('Kích thước tính bằng cm, tối đa 2 chữ số thập phân.');
            if (!fitsDigits(values.minOrder, 9, 3))
                return tr('Số lượng đặt tối thiểu tối đa 3 chữ số thập phân.');
            if (
                !Number.isFinite(Number(values.vat)) ||
                Number(values.vat) < 0 ||
                Number(values.vat) > 100
            )
                return tr('Thuế suất VAT phải từ 0 đến 100%.');
            if (editing && !nutritionChanged) return '';
            if (!nutrition.basis.trim())
                return tr('Vui lòng nhập lượng tham chiếu cho bảng dinh dưỡng, ví dụ 100g.');
            if (nutrition.rows.length === 0)
                return tr('Bảng dinh dưỡng cần ít nhất một thành phần.');
            if (
                nutrition.rows.some((row) => !row.vi.trim() || !row.en.trim() || !row.amount.trim())
            )
                return tr('Mỗi dòng dinh dưỡng cần đủ tên tiếng Việt, tên tiếng Anh và hàm lượng.');
            for (const lang of ['vi', 'en'] as const) {
                const names = nutrition.rows.map((row) => row[lang].trim().toLowerCase());
                if (new Set(names).size !== names.length)
                    return tr('Mỗi thành phần dinh dưỡng chỉ được nhập một lần.');
            }
        }
        if (index === 2) {
            if (missing('price') || (tiers.length > 0 && !hasValue('price'))) return tr('Vui lòng nhập giá niêm yết.');
            const price = Number(values.price),
                min = Number(values.minOrder);
            if (![price, min].every(Number.isFinite) || price < 0 || !Number.isInteger(price) || min <= 0)
                return tr('Giá phải là số nguyên không âm và số lượng tối thiểu phải lớn hơn 0.');
            const sorted = [...tiers].sort((a, b) => Number(a.min) - Number(b.min));
            if (tiers.some((tier, index) => tier.unlimited && index !== tiers.length - 1))
                return tr('Chỉ bậc giá cuối cùng được phép không giới hạn.');
            for (let i = 0; i < sorted.length; i++) {
                const tier = sorted[i],
                    low = Number(tier.min),
                    high = tier.unlimited ? null : Number(tier.max),
                    tierPrice = Number(tier.price);
                if (
                    !tier.min.trim() ||
                    !tier.price.trim() ||
                    (!tier.unlimited && !tier.max.trim()) ||
                    (tier.unlimited && i !== sorted.length - 1) ||
                    !Number.isFinite(low) ||
                    !/^\d{1,9}(?:\.\d{1,3})?$/.test(tier.min) ||
                    low < min ||
                    !Number.isFinite(tierPrice) ||
                    !Number.isInteger(tierPrice) ||
                    tierPrice < 0 ||
                    tierPrice > price ||
                    (high != null && (!Number.isFinite(high) || !/^\d{1,9}(?:\.\d{1,3})?$/.test(tier.max) || high < low)) ||
                    (i > 0 && (sorted[i - 1].unlimited || Number(sorted[i - 1].max) >= low))
                )
                    return tr(
                        'Kiểm tra bậc giá: số lượng phải hợp lệ, không chồng lấn và đơn giá không vượt giá niêm yết.',
                    );
            }
        }
        return '';
    }

    function go(next: number) {
        if (busy || pendingHelper) return;
        for (let i = 0; i < Math.min(next, 3); i++) {
            const problem = validate(i);
            if (problem) {
                setError(problem);
                setStep(i);
                return;
            }
        }
        setError('');
        setStep(next);
    }

    async function createProduct() {
        if (editLocked || submitting.current || busy || created) return;
        for (let i = 0; i < 3; i++) {
            const problem = validate(i);
            if (problem) {
                setError(problem);
                setStep(i);
                return;
            }
        }
        const optionalNumber = (key: string) => (values[key]?.trim() ? Number(values[key]) : null);
        const nutritionFacts = editing && !nutritionChanged ? product.nutritionFacts : nutrition.rows.map((row) => ({
            nutrient: row.vi.trim(),
            nutrientEn: row.en.trim(),
            amount: row.amount.trim(),
        }));
        submitting.current = true;
        setBusy(true);
        setError('');
        const sellingSpec = sellingSpecTexts();
        const payload = {
            nameVi: values.nameVi.trim(),
            nameEn: values.nameEn.trim(),
            sku: values.sku.trim(),
            categoryId: values.category || null,
            brandId: values.brand || null,
            distributorId: values.distributor || null,
            origin: values.origin || null,
            descriptionVi: values.descriptionVi?.trim() || null,
            descriptionEn: values.descriptionEn?.trim() || null,
            note: values.note || null,
            specVi: values.specVi || null,
            specEn: values.specEn || null,
            netWeight: optionalNumber('netWeight'),
            tareWeight: optionalNumber('tareWeight'),
            volume: values.volume?.trim() ? roundVolume(values.volume) : null,
            length: optionalNumber('length'),
            width: optionalNumber('width'),
            height: optionalNumber('height'),
            technicalVi: sellingSpec.vi,
            technicalEn: sellingSpec.en,
            complianceVi: values.complianceVi?.trim() || null,
                complianceEn: values.complianceEn?.trim() || null,
                originDetailVi: values.originDetailVi?.trim() || null,
                originDetailEn: values.originDetailEn?.trim() || null,
                storageVi: storageText('vi'),
            storageEn: storageText('en'),
            shelfLifeValue: values.shelfLifeValue?.trim() ? Number(values.shelfLifeValue) : null,
            shelfLifeUnit: values.shelfLifeValue?.trim() ? values.shelfLifeUnit || 'MONTH' : null,
            unit: values.unit,
            price: optionalNumber('price'),
            vat: optionalNumber('vat'),
            minOrder: Number(values.minOrder),
            tiers: tiers.map((tier) => ({
                min: Number(tier.min),
                max: tier.unlimited ? null : Number(tier.max),
                price: Number(tier.price),
            })),
            nutritionBasis: nutrition.basis.trim() || null,
            nutritionFacts,
        };
        const body = new FormData();
        body.append('data', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
        if (image) body.append('image', image);
        try {
            const result = await http.request<{ data: { id: string; sku: string } }>({
                method: product ? 'put' : 'post',
                url: product ? `/api/logistics/products/${product.id}` : '/api/logistics/products',
                data: body,
            });
            setCreated(result.data.data);
            void queryClient.invalidateQueries({ queryKey: ['logistics', 'editable-products'] });
            if (product) void invalidateChangedProduct(product.id);
        } catch (err) {
            if (editing && axios.isAxiosError(err) && err.response?.data?.code === 'WAREHOUSE_PRODUCT_NOT_DRAFT') {
                setPublicationChanged(true);
                void queryClient.invalidateQueries({ queryKey: ['logistics', 'editable-products'] });
                return;
            }
            if (axios.isAxiosError(err) && err.response?.data?.code === 'WAREHOUSE_PRODUCT_SKU_EXISTS') {
                setError(tr('SKU đã tồn tại hoặc dữ liệu bị trùng. Vui lòng kiểm tra lại.'));
                setStep(0);
                return;
            }
            if (axios.isAxiosError(err) && err.response?.data?.code === 'WAREHOUSE_PRODUCT_UNIT_IN_USE') {
                setError(tr('Không thể đổi đơn vị bán khi sản phẩm đã có tồn kho hoặc giao dịch liên quan.'));
                setStep(1);
                return;
            }
            setError(
                axios.isAxiosError(err) && err.response?.status === 409
                    ? tr(editing ? 'Dữ liệu đã thay đổi hoặc đang được sử dụng. Vui lòng kiểm tra lại.' : 'SKU đã tồn tại hoặc dữ liệu bị trùng. Vui lòng kiểm tra lại.')
                    : tr(editing ? 'Không thể cập nhật sản phẩm. Kiểm tra thông tin và thử lại.' : 'Không thể tạo sản phẩm. Kiểm tra thông tin và thử lại.'),
            );
        } finally {
            submitting.current = false;
            setBusy(false);
        }
    }

    useEffect(
        () => () => {
            if (imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
        },
        [imagePreview],
    );

    function field(
        key: string,
        label: string,
        options?: { type?: string; placeholder?: string; area?: boolean },
    ) {
        const pair = bilingual[key];
        const props = {
            id: key,
            value: values[key] || '',
            onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
                const value = event.target.value;
                setValues((current) => ({ ...current, [key]: value }));
                // Nội dung nguồn đổi thì gợi ý cũ ở ô bên kia không còn đúng.
                if (suggestions[key]) dropSuggestion(key);
                const stale = pair && suggestions[pair.counterpart];
                if (stale && stale.sourceText !== value.trim()) dropSuggestion(pair.counterpart);
            },
            className: inputClass,
            placeholder: options?.placeholder,
        };
        const suggestion = pair ? suggestions[key] : undefined;
        const canSuggest = pair && !!values[pair.counterpart]?.trim();
        return (
            <div className="block text-sm font-semibold">
                <div className="flex items-center justify-between gap-3">
                    <label htmlFor={key}>{requiredLabel(label)}</label>
                    {canSuggest && suggestion?.status !== 'loading' && (
                        <button
                            type="button"
                            onClick={() => void requestSuggestion(key)}
                            className="inline-flex shrink-0 items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold text-store-green underline underline-offset-2"
                        >
                            <Sparkles size={13} aria-hidden="true" />
                            {pair.lang === 'en'
                                ? tr('Dịch từ tiếng Việt')
                                : tr('Dịch từ tiếng Anh')}
                        </button>
                    )}
                </div>
                {options?.area ? (
                    <>
                        <textarea {...props} maxLength={/^(compliance|originDetail)/.test(key) ? 3000 : undefined} className={`${inputClass} resize-none`} rows={3} />
                        <span
                            className={`mt-1 block text-right text-xs font-normal ${countWords(values[key]) > MAX_TEXT_WORDS ? 'text-red-600' : 'text-store-muted'}`}
                        >
                            {countWords(values[key])}/{MAX_TEXT_WORDS} {tr('chữ')}
                        </span>
                    </>
                ) : (
                    <input
                        {...props}
                        type={options?.type || 'text'}
                        min={options?.type === 'number' ? '0' : undefined}
                        maxLength={key.startsWith('sellingSpec') ? 200 : undefined}
                    />
                )}
                {suggestion && (
                    <div
                        className="mt-2 rounded border border-store-line bg-store-cream px-3 py-2 font-normal"
                        role="status"
                        aria-live="polite"
                    >
                        {suggestion.status === 'loading' && (
                            <span className="inline-flex items-center gap-2 text-store-muted">
                                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                                {tr('AI đang gợi ý bản dịch…')}
                            </span>
                        )}
                        {suggestion.status === 'error' && (
                            <span className="flex items-center justify-between gap-3 text-red-700">
                                {suggestion.error}
                                <button
                                    type="button"
                                    onClick={() => dropSuggestion(key)}
                                    className="shrink-0 border-0 bg-transparent p-0 text-xs font-semibold text-black underline"
                                >
                                    {tr('Đóng')}
                                </button>
                            </span>
                        )}
                        {suggestion.status === 'ready' && (
                            <>
                                <p className="flex items-center gap-1 text-xs font-semibold text-store-green">
                                    <Sparkles size={12} aria-hidden="true" /> {tr('Gợi ý từ AI')}
                                </p>
                                <p className="mt-1 whitespace-pre-line text-sm text-black">
                                    {suggestion.text}
                                </p>
                                <div className="mt-2 flex gap-3">
                                    <Button
                                        type="button"
                                        onClick={() => acceptSuggestion(key)}
                                        variant="primary" size="sm"
                                    >
                                        {values[key]?.trim()
                                            ? tr('Thay bằng gợi ý')
                                            : tr('Dùng gợi ý')}
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => dropSuggestion(key)}
                                        className="border-0 bg-transparent p-0 text-xs font-semibold underline"
                                    >
                                        {tr('Bỏ qua')}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        );
    }
    function skuField() {
        return (<div className="space-y-2">
                            {field('sku', step === 0 ? (english ? 'SKU · can be added in step 2' : 'SKU · có thể nhập ở bước 2') : tr('Mã SKU *'))}
                            <button type="button" className="font-semibold text-sm text-store-green underline disabled:opacity-50" disabled={!!pendingHelper || !(values.nameVi?.trim() || values.nameEn?.trim())} onClick={suggestSku}>
                                {pendingHelper === 'sku' ? '…' : english ? 'Suggest SKU with AI' : 'Gợi ý SKU bằng AI'}
                            </button>
                            {suggestedSku && <div className="rounded-lg bg-surface-green p-3 text-sm">
                                {english ? suggestedSku.rule : suggestedSku.rule.split('-').map(token => ({
                                    BRAND:'Thương hiệu', PRODUCT:'Sản phẩm', PACK:'Quy cách', CATEGORY:'Danh mục', ORIGIN:'Xuất xứ',
                                } as Record<string,string>)[token]).join(' · ')}
                                <strong className="block break-all my-1">{suggestedSku.sku}</strong>
                                <Button type="button" onClick={() => { setValues(prev => ({...prev, sku: suggestedSku.sku})); setSuggestedSku(null); }}>{english ? 'Apply' : 'Áp dụng'}</Button>
                            </div>}
                        </div>);
    }

    function categoryOptions(items: HomeCategory[], depth = 0): ReactNode[] {
        return items.flatMap((category) => [
            <option key={category.id} value={category.id} disabled={depth === 0}>
                {'— '.repeat(depth)}
                {english ? category.nameEn || category.nameVi : category.nameVi}
            </option>,
            ...categoryOptions(category.children || [], depth + 1),
        ]);
    }
    const categoryName = (items: HomeCategory[]): string => {
        for (const category of items) {
            if (category.id === values.category)
                return english ? category.nameEn || category.nameVi : category.nameVi;
            const child = categoryName(category.children || []);
            if (child) return child;
        }
        return '';
    };
    const unitNames: Record<string, string> = {
        KG: 'kg',
        BOTTLE: 'chai',
        PIECE: tr('cái'),
        PACK: tr('gói'),
        TRAY: 'khay',
        BOX: tr('hộp'),
        BAG: tr('túi'),
        CAN: 'lon',
        TIN: tr('hộp thiếc'),
        TUB: tr('hộp nhựa'),
        CASE: tr('thùng'),
    };
    const cellInputClass =
        'w-full rounded border border-black/40 bg-white px-3 py-2 text-sm font-normal text-black outline-none focus:border-black focus:ring-0 read-only:bg-store-cream disabled:bg-store-cream';
    const numberCell = (key: string, label: string, placeholder?: string) => (
        <input
            type="number"
            min="0"
            step={key === 'volume' ? '0.01' : 'any'}
            aria-label={label}
            placeholder={placeholder}
            value={values[key] || ''}
            onChange={(e) => setValues((current) => ({ ...current, [key]: e.target.value }))}
            className={cellInputClass}
        />
    );
    // Ví dụ "Quy cách bán" theo đơn vị bán đang chọn, để staff thấy đây là cách đóng thùng/lốc khi bán sỉ.
    const sellingSpecExamples: Record<string, { vi: string; en: string }> = {
        KG: { vi: 'Thùng 10 kg', en: 'Case of 10 kg' },
        BOTTLE: { vi: 'Thùng 12 chai', en: 'Case of 12 bottles' },
        PIECE: { vi: 'Hộp 20 cái', en: 'Box of 20 pieces' },
        PACK: { vi: 'Thùng 30 gói', en: 'Case of 30 packs' },
        TRAY: { vi: 'Thùng 10 khay', en: 'Case of 10 trays' },
        BOX: { vi: 'Thùng 12 hộp', en: 'Case of 12 boxes' },
        BAG: { vi: 'Bao 10 túi', en: 'Sack of 10 bags' },
        CAN: { vi: 'Thùng 24 lon', en: 'Case of 24 cans' },
        TIN: { vi: 'Thùng 12 hộp thiếc', en: 'Case of 12 tins' },
        TUB: { vi: 'Thùng 6 hộp nhựa', en: 'Case of 6 tubs' },
        CASE: { vi: 'Bán nguyên thùng, không tách lẻ', en: 'Sold by the case only' },
    };
    const sellingSpecExample = sellingSpecExamples[values.unit || ''] ?? sellingSpecExamples.CAN;
    const suggestedVolume = volumeFromDimensions(values.length, values.width, values.height);
    // 7 thông số kỹ thuật cố định; nhãn theo ngôn ngữ staff đang chọn ở language switcher.
    const specRows: { label: string; hint?: string; hintId?: string; input: ReactNode }[] = [
        {
            label: tr('Đơn vị bán'),
            input: (
                <Select
                    ariaLabel={tr('Đơn vị bán')}
                    disabled={editLocked || busy}
                    value={values.unit || ''}
                    onValueChange={(value) => setValues((current) => ({ ...current, unit: value }))}
                >
                    <option value="">{tr('Chọn đơn vị')}</option>
                    {Object.entries(unitNames).map(([code, label]) => (
                        <option key={code} value={code}>
                            {label}
                        </option>
                    ))}
                </Select>
            ),
        },
        {
            label: tr('Số lượng đặt tối thiểu'),
            input: numberCell('minOrder', tr('Số lượng đặt tối thiểu')),
        },
        {
            label: tr('Quy cách bán'),
            hintId: 'spec-hint-sellingSpec',
            hint: tr(
                'Cách đóng nhiều đơn vị thành thùng hoặc lốc khi bán sỉ và giao hàng. Nếu chỉ bán lẻ, ghi "Bán lẻ từng đơn vị".',
            ),
            input: (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {field('sellingSpecVi', tr('Tiếng Việt'), {
                        placeholder: `${tr('Ví dụ:')} ${sellingSpecExample.vi}`,
                    })}
                    {field('sellingSpecEn', tr('Tiếng Anh'), {
                        placeholder: `${tr('Ví dụ:')} ${sellingSpecExample.en}`,
                    })}
                </div>
            ),
        },
        {
            label: tr('Khối lượng tịnh (kg)'),
            input: numberCell('netWeight', tr('Khối lượng tịnh (kg)')),
        },
        {
            label: tr('Khối lượng bao bì (kg)'),
            input: numberCell('tareWeight', tr('Khối lượng bao bì (kg)')),
        },
        {
            label: tr('Kích thước D × R × C (cm)'),
            input: (
                <div className="grid grid-cols-3 gap-2">
                    {numberCell('length', tr('Chiều dài (cm)'), tr('Dài'))}
                    {numberCell('width', tr('Chiều rộng (cm)'), tr('Rộng'))}
                    {numberCell('height', tr('Chiều cao (cm)'), tr('Cao'))}
                </div>
            ),
        },
        {
            label: tr('Thể tích (cm³)'),
            hintId: 'spec-hint-volume',
            hint: tr('Đơn vị cm³ (1 ml = 1 cm³).'),
            input: (
                <div className="flex gap-2">
                    {numberCell('volume', tr('Thể tích (cm³)'), tr('Ví dụ: 500'))}
                    <Button
                        type="button"
                        disabled={!suggestedVolume}
                        onClick={() =>
                            setValues((current) => ({ ...current, volume: suggestedVolume }))
                        }
                        variant="outline" size="sm" className="shrink-0"
                    >
                        {tr('Tính từ kích thước')}
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="mx-auto max-w-[1200px] space-y-6 text-black">
            <PageNav
                back={{
                    label: request ? tr('Quay lại yêu cầu') : tr('Quay lại sổ cái tồn kho'),
                    onClick: () => askExit(onClose),
                    disabled: busy,
                }}
            />
            <LogisticsPageHeader
                number={request ? '04' : '03'}
                label={request ? tr('Yêu cầu khách hàng') : tr('Quản lý kho')}
                title={tr(editing ? 'Chỉnh sửa sản phẩm' : 'Tạo sản phẩm mới')}
            >
                {onEdit && <div className="flex shrink-0 flex-wrap justify-end gap-2">
                    {onCreateMode && <Button type="button" disabled={busy} onClick={() => askExit(onCreateMode)} variant="outline">{tr('Tạo sản phẩm mới')}</Button>}
                    <Button type="button" disabled={busy} onClick={() => askExit(onEdit)} variant="secondary">{tr('Chỉnh sửa sản phẩm')}</Button>
                </div>}
            </LogisticsPageHeader>
            <ConfirmModal workspace open={!!exitAction || blocker.state === 'blocked'} busy={busy}
                title={tr('Thay đổi chưa lưu')} message={tr('Bạn có muốn rời biểu mẫu mà không lưu thay đổi?')}
                confirmLabel={tr('Xác nhận')} cancelLabel={tr('Hủy')}
                onCancel={() => { setExitAction(null); if (blocker.state === 'blocked') blocker.reset(); }}
                onConfirm={confirmExit} />
            {editLocked ? (
                <p role="alert" className="rounded-lg border border-solid border-store-line bg-store-cream p-4 text-sm">
                    {tr('Chỉ sản phẩm nháp mới được chỉnh sửa. Vui lòng chọn sản phẩm nháp khác.')}
                </p>
            ) : created ? (
                <div className="rounded-xl border border-green-300 bg-green-50 p-6" role="status">
                    <p className="font-bold text-green-800">
                        {tr(editing ? 'Đã cập nhật sản phẩm' : 'Đã tạo sản phẩm nháp') + ' '}
                        {created.sku}.
                    </p>
                    {!editing && <p className="mt-2 text-sm text-green-800">
                        {tr('Sản phẩm chưa được đăng bán. Bạn có thể nhập tồn kho cho sản phẩm này.')}
                    </p>}
                    <Button
                        type="button"
                        onClick={() => (onCreated ? onCreated(created) : onClose())}
                        variant="primary" className="mt-4"
                    >
                        {onCreated ? tr('Tiếp tục nhập hàng') : tr(editing ? 'Tạo sản phẩm mới' : 'Quay lại sổ cái tồn kho')}
                    </Button>
                </div>
            ) : (
                <>
                    <div className="rounded-xl border-2 border-black bg-white p-5">
                        <div className="grid grid-cols-4 gap-3">
                            {steps.map((label, index) => (
                                <button
                                    type="button"
                                    key={label}
                                    disabled={busy}
                                    onClick={() => go(index)}
                                    aria-current={step === index ? 'step' : undefined}
                                    className={`flex items-center gap-3 rounded-lg border px-3 py-3 text-left ${step === index ? 'border-black bg-store-yellow' : 'border-store-line bg-white'}`}
                                >
                                    <span
                                        className={`grid size-8 shrink-0 place-items-center rounded-full border border-black text-xs font-bold ${index < step ? 'bg-store-green text-white' : 'bg-white'}`}
                                    >
                                        {index < step ? <Check size={16} /> : `0${index + 1}`}
                                    </span>
                                    <span className="text-xs font-semibold">{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    {request && (
                        <div className="rounded-lg border border-store-line bg-store-cream px-5 py-4 text-sm">
                            <span className="font-bold">{tr('Yêu cầu đang xử lý:')}</span>{' '}
                            {request.productName}
                            {request.customerNote && (
                                <span className="ml-2 text-store-muted">
                                    · {request.customerNote}
                                </span>
                            )}
                        </div>
                    )}
                    <section className="rounded-xl border-2 border-black bg-white p-7">
                        <h2 className="font-subheading text-2xl font-bold">{steps[step]}</h2>
                        <p className="mt-1 border-b border-store-line pb-5 text-sm text-store-muted">
                            {
                                [
                                    tr('Nhập những thông tin nhận diện sản phẩm.'),
                                    tr('Bổ sung quy cách, bảo quản và nguồn gốc.'),
                                    tr('Thiết lập giá bán và số lượng đặt hàng.'),
                                    tr('Kiểm tra lại thông tin trước khi hoàn tất.'),
                                ][step]
                            }
                        </p>
                        {step === 0 && (
                            <div className="mt-5 space-y-5">
                                <div className="grid grid-cols-2 gap-4">
                                    {field('nameVi', tr('Tên sản phẩm · Tiếng Việt *'))}
                                    {field('nameEn', tr('Tên sản phẩm · Tiếng Anh *'))}
                                    {skuField()}
                                    <div className="block text-sm font-semibold">
                                        {requiredLabel(tr('Danh mục con *'))}{' '}
                                        <Select
                                            value={values.category || ''}
                                            onValueChange={(value) =>
                                                setValues({ ...values, category: value })
                                            }
                                            className="mt-2"
                                            searchable
                                            ariaLabel={tr('Danh mục con *')}
                                        >
                                            <option value="">{tr('Chọn danh mục con')}</option>
                                            {categoryOptions(categories)}
                                        </Select>
                                    </div>
                                    <div className="block text-sm font-semibold">
                                        {requiredLabel(tr('Thương hiệu *'))}{' '}
                                        <Select
                                            value={values.brand || ''}
                                            onValueChange={value => {
                                    setAddingBrand(value === '__add');
                                    if (value !== '__add') setValues({ ...values, brand: value });
                                }}
                                            className="mt-2"
                                            searchable
                                            ariaLabel={tr('Thương hiệu *')}
                                        >
                                            <option value="">{tr('Chọn thương hiệu')}</option>
                                            <option data-pinned value="__add">{english ? '+ Add brand' : '+ Thêm thương hiệu'}</option>
                                {brands.map((brand) => (
                                                <option key={brand.id} value={brand.id}>
                                                    {brand.name}
                                                </option>
                                            ))}
                                        </Select>
                            {addingBrand && <div className="mt-2 flex flex-wrap gap-2">
                                <input className={inputClass} maxLength={150} value={brandName} placeholder={english ? 'New brand' : 'Tên thương hiệu mới'} onChange={ev => setBrandName(ev.target.value)} />
                                <Button type="button" disabled={!brandName.trim() || !!pendingHelper} onClick={addBrand}>{english ? 'Add and select' : 'Thêm và chọn'}</Button>
                                <Button type="button" variant="outline" onClick={() => setAddingBrand(false)}>{english ? 'Cancel' : 'Hủy'}</Button>
                            </div>}
                                    </div>
                                    <div className="block text-sm font-semibold">
                                        {requiredLabel(tr('Xuất xứ *'))}{' '}
                                        <Select
                                            value={values.origin || ''}
                                            onValueChange={(value) =>
                                                setValues({ ...values, origin: value })
                                            }
                                            className="mt-2"
                                            searchable
                                            ariaLabel={tr('Xuất xứ *')}
                                        >
                                            <option value="">
                                                {countries.length || countriesError
                                                    ? tr('Chọn quốc gia')
                                                    : tr('Đang tải danh sách quốc gia…')}
                                            </option>
                                            {editing && values.origin && !countries.some(country => country.value === values.origin) && <option value={values.origin}>{values.origin}</option>}
                                            {countries.map((country) => (
                                                <option key={country.code} value={country.value}>
                                                    {english ? country.nameEn : country.nameVi}
                                                </option>
                                            ))}
                                        </Select>
                                        {countriesError && (
                                            <span
                                                role="alert"
                                                className="mt-1 block text-xs font-normal text-red-700"
                                            >
                                                {tr(
                                                    'Không tải được danh sách quốc gia. Vui lòng tải lại trang.',
                                                )}
                                            </span>
                                        )}
                                    </div>
                                    <div className="block text-sm font-semibold">
                                        {requiredLabel(tr('Nhà phân phối *'))}{' '}
                                        <Select
                                            value={values.distributor || ''}
                                            onValueChange={(value) =>
                                                setValues({
                                                    ...values,
                                                    distributor: value,
                                                })
                                            }
                                            className="mt-2"
                                            searchable
                                            ariaLabel={tr('Nhà phân phối *')}
                                        >
                                            <option value="">{tr('Chọn nhà phân phối')}</option>
                                            {distributors.map((distributor) => (
                                                <option key={distributor.id} value={distributor.id}>
                                                    {distributor.name}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                </div>
                                {catalogError && (
                                    <p role="alert" className="text-sm text-red-700">
                                        {tr(
                                            'Không tải được danh mục hoặc thương hiệu. Vui lòng kiểm tra kết nối.',
                                        ) + ' '}
                                    </p>
                                )}
                                <label className="flex cursor-pointer items-center gap-4 rounded-lg border border-dashed border-black/50 bg-store-cream p-4">
                                    <span className="grid size-12 place-items-center overflow-hidden rounded bg-white">
                                        {imagePreview ? (
                                            <img
                                                src={imagePreview}
                                                alt={tr('Ảnh sản phẩm đã chọn')}
                                                className="size-full object-cover"
                                            />
                                        ) : (
                                            <ImagePlus size={22} />
                                        )}
                                    </span>
                                    <span className="text-sm">
                                        <strong className="block">{tr('Ảnh sản phẩm')}</strong>
                                        <span className="text-store-muted">
                                            {image
                                                ? image.name
                                                : tr('Chọn ảnh JPG, PNG hoặc WebP (tối đa 5 MB)')}
                                        </span>
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="sr-only"
                                        onChange={(e) => {
                                            const selected = e.target.files?.[0] || null;
                                            e.target.value = '';
                                            if (!selected) return;
                                            if (selected.size > 5 * 1024 * 1024 ||
                                                !['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
                                                setError(tr('Chọn ảnh JPG, PNG hoặc WebP (tối đa 5 MB)'));
                                                return;
                                            }
                                            setError('');
                                            setCropSource({ url: URL.createObjectURL(selected), name: selected.name });
                                        }}
                                    />
                                </label>
                                <div className="grid grid-cols-2 gap-4">
                                    {field('descriptionVi', tr('Mô tả · Tiếng Việt *'), {
                                        area: true,
                                    })}
                                    {field('descriptionEn', tr('Mô tả · Tiếng Anh *'), {
                                        area: true,
                                    })}
                                </div>
                                {field('note', tr('Ghi chú'), { area: true })}
                            </div>
                        )}
                        {step === 1 && (
                            <div className="mt-5 space-y-6">
                        {skuField()}
                                <div className="grid grid-cols-2 gap-4">
                                    {field('specVi', tr('Quy cách đóng gói · Tiếng Việt *'), {
                                        placeholder: tr('Ví dụ: Bao 10kg'),
                                    })}
                                    {field('specEn', tr('Quy cách đóng gói · Tiếng Anh *'), {
                                        placeholder: tr('Ví dụ: 10kg bag'),
                                    })}
                                </div>
                                <div className="space-y-3 border-t border-store-line pt-5">
                                    <h3 className="font-semibold">
                                        {requiredLabel(tr('Thông số kỹ thuật *'))}
                                    </h3>
                                    {/* Bảng cố định 7 dòng: cột thông số theo ngôn ngữ đang chọn, staff chỉ nhập cột giá trị. */}
                                    <div className="overflow-hidden rounded border border-black/40">
                                        <table className="w-full table-fixed border-collapse text-sm">
                                            <thead className="bg-store-cream">
                                            <tr>
                                                <th
                                                    scope="col"
                                                    className="w-[38%] px-3 py-2 text-left font-semibold"
                                                >
                                                    {tr('Thông số')}
                                                </th>
                                                <th
                                                    scope="col"
                                                    className="px-3 py-2 text-left font-semibold"
                                                >
                                                    {tr('Giá trị')}
                                                </th>
                                            </tr>
                                            </thead>
                                            <tbody>
                                            {specRows.map((row) => (
                                                <tr
                                                    key={row.label}
                                                    className="border-t border-black/10"
                                                >
                                                    <th
                                                        scope="row"
                                                        className="px-3 py-2 text-left align-middle font-medium"
                                                    >
                                                        {row.label}
                                                        {row.hint && (
                                                            <span
                                                                id={row.hintId}
                                                                className="mt-1 block text-xs font-normal leading-5 text-black/60"
                                                            >
                                                                    {row.hint}
                                                                </span>
                                                        )}
                                                    </th>
                                                    <td className="px-2 py-2">{row.input}</td>
                                                </tr>
                                            ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                                <div className="space-y-5 border-t border-store-line pt-5">
                                    {[['originDetail', english ? 'Origin details' : 'Chi tiết nguồn gốc'], ['compliance', english ? 'Food safety & VAT' : 'An toàn thực phẩm và VAT']].map(([key,label]) => (
                                <div key={key} className="grid gap-4 md:grid-cols-2">
                                    {field(key+'Vi', label+' · VI', {area:true})}
                                    {field(key+'En', label+' · EN', {area:true})}
                                </div>
                            ))}
                            {[['storage', tr('Bảo quản và sơ chế')]].map(([key, label]) => (
                                        <div key={key} className="grid grid-cols-2 gap-4">
                                            {field(`${key}Vi`, `${label} · ${tr('Tiếng Việt')} *`, {
                                                area: true,
                                            })}
                                            {field(`${key}En`, `${label} · ${tr('Tiếng Anh')} *`, {
                                                area: true,
                                            })}
                                        </div>
                                    ))}
                                </div>
                                <div className="space-y-2">
                                    <h3 className="font-semibold">{tr('Hạn sử dụng sản phẩm')}</h3>
                                    <p className="text-sm text-store-muted">{tr('Nhập thời hạn theo nhãn sản phẩm. Ngày sản xuất của từng lô được nhập khi nhập hàng vào kho. Để trống nếu chưa xác minh.')}</p>
                                    <div className="flex flex-wrap items-end gap-3">
                                        <label htmlFor="shelfLifeValue" className="block text-sm font-semibold">
                                            {tr('Thời hạn')}
                                            <input
                                                id="shelfLifeValue"
                                                type="number"
                                                min="1"
                                                max="3650"
                                                step="1"
                                                value={values.shelfLifeValue ?? ''}
                                                onChange={(event) => setValues((current) => ({ ...current, shelfLifeValue: event.target.value }))}
                                                placeholder={tr('VD: 3')}
                                                className={`${inputClass} w-32`}
                                            />
                                        </label>
                                        <label htmlFor="shelfLifeUnit" className="block text-sm font-semibold">
                                            {tr('Đơn vị')}
                                            <select
                                                id="shelfLifeUnit"
                                                value={values.shelfLifeUnit || 'MONTH'}
                                                onChange={(event) => setValues((current) => ({ ...current, shelfLifeUnit: event.target.value }))}
                                                className={`${inputClass} w-32`}
                                            >
                                                {SHELF_LIFE_UNITS.map((unit) => (
                                                    <option key={unit} value={unit}>{shelfLifeUnitLabel(unit, staffLang)}</option>
                                                ))}
                                            </select>
                                        </label>
                                        <span className="pb-3 text-sm font-semibold text-store-ink">{english ? 'from the lot manufacturing date' : 'kể từ ngày sản xuất của lô'}</span>
                                    </div>
                                    {!values.shelfLifeValue?.trim() && values.shelfLifeVi?.trim() && !shelfLifeChanged() && (
                                        <p className="text-xs text-store-muted">{tr('Hạn sử dụng đang lưu')}: {values.shelfLifeVi}</p>
                                    )}
                                </div>
                                <div className="space-y-3 border-t border-store-line pt-5">
                                    <h3 className="font-semibold">
                                        {tr('An toàn thực phẩm và VAT')}
                                    </h3>
                                    <div className="max-w-xs">
                                        {field('vat', tr('Thuế suất VAT (%) *'), {
                                            type: 'number',
                                            placeholder: '8',
                                        })}
                                    </div>
                                </div>
                                <div className="space-y-4 border-t border-store-line pt-5">
                                    <div>
                                        <h3 className="font-semibold">
                                            {requiredLabel(tr('Thông tin dinh dưỡng *'))}
                                        </h3>
                                    </div>
                                    <label className="block text-sm font-semibold">
                                        {tr('Giá trị ước tính trên')}
                                        <input
                                            value={nutrition.basis}
                                            onChange={(e) =>
                                                setNutrition({
                                                    ...nutrition,
                                                    basis: e.target.value,
                                                })
                                            }
                                            maxLength={100}
                                            placeholder="100g"
                                            className={inputClass}
                                        />
                                    </label>
                                    <BilingualNutritionEditor
                                        rows={nutrition.rows}
                                        onChange={(rows) => {
                                            nutritionTranslationRequest.current?.abort();
                                            nutritionTranslationRequest.current = null;
                                            setNutritionTranslation(null);
                                            setNutrition({ ...nutrition, rows });
                                        }}
                                        labels={{
                                            heading: { vi: tr('Tiếng Việt'), en: tr('Tiếng Anh') },
                                            nutrient: {
                                                vi: 'Thành phần dinh dưỡng',
                                                en: 'Nutrient',
                                            },
                                            amount: { vi: 'Hàm lượng', en: 'Amount' },
                                            addRow: tr('+ Thêm thành phần'),
                                            remove: tr('Xóa'),
                                            nutrientPlaceholder: {
                                                vi: 'Ví dụ: Chất đạm',
                                                en: 'e.g. Protein',
                                            },
                                            amountPlaceholder: '20g',
                                        }}
                                        headerExtra={(lang) => {
                                            const source = lang === 'en' ? 'vi' : 'en';
                                            const translation =
                                                nutritionTranslation?.target === lang
                                                    ? nutritionTranslation
                                                    : null;
                                            if (translation?.status === 'loading')
                                                return (
                                                    <span className="inline-flex items-center gap-1 text-xs font-normal text-store-muted">
                                                        <Loader2
                                                            size={13}
                                                            className="animate-spin"
                                                            aria-hidden="true"
                                                        />
                                                        {tr('AI đang gợi ý bản dịch…')}
                                                    </span>
                                                );
                                            return (
                                                <span className="flex flex-col items-end gap-1">
                                                    {nutrition.rows.some((row) =>
                                                        row[source].trim(),
                                                    ) && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void translateNutrition(lang)
                                                            }
                                                            className="inline-flex shrink-0 items-center gap-1 border-0 bg-transparent p-0 text-xs font-semibold text-store-green underline underline-offset-2"
                                                        >
                                                            <Sparkles
                                                                size={13}
                                                                aria-hidden="true"
                                                            />
                                                            {lang === 'en'
                                                                ? tr('Dịch từ tiếng Việt')
                                                                : tr('Dịch từ tiếng Anh')}
                                                        </button>
                                                    )}
                                                    {translation?.status === 'error' && (
                                                        <span
                                                            role="alert"
                                                            className="text-xs font-normal text-red-700"
                                                        >
                                                            {translation.error}
                                                        </span>
                                                    )}
                                                </span>
                                            );
                                        }}
                                    />
                                </div>
                            </div>
                        )}
                        {step === 2 && (
                            <div className="mt-5 space-y-5">
                                <div className="grid grid-cols-2 gap-4">
                                    {field('price', tr('Giá niêm yết (đ) *'), { type: 'number' })}
                                </div>
                                <div className="flex items-center justify-between border-t border-store-line pt-5">
                                    <h3 className="font-semibold">{tr('Bậc giá sỉ')} · MOQ {values.minOrder}</h3>
                                    <Button
                                        type="button"
                                        disabled={
                                            tiers.length >= 100 ||
                                            tiers.some((tier) => tier.unlimited)
                                        }
                                        onClick={() =>
                                            setTiers((current) => [...current, { min: '', max: '', price: '', unlimited: false }])
                                        }
                                        variant="outline"
                                    >
                                        {tr('+ Thêm bậc giá') + ' '}
                                    </Button>
                                </div>
                                {tiers.map((tier, index) => (
                                    <div
                                        key={index}
                                        className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-3"
                                    >
                                        {(['min', 'max', 'price'] as const).map((key, column) => (
                                            <label key={key} className="text-xs font-semibold">
                                                {
                                                    [
                                                        tr('Từ số lượng'),
                                                        tr('Đến số lượng'),
                                                        tr('Đơn giá (đ)'),
                                                    ][column]
                                                }
                                                <input
                                                    type="number"
                                                    min={key === 'price' ? '0' : '0.001'}
                                                    step={key === 'price' ? '1' : '0.001'}
                                                    disabled={(key === 'min' && index === 0) || (key === 'max' && tier.unlimited)}
                                                    placeholder={
                                                        key === 'max' && tier.unlimited
                                                            ? tr('Không giới hạn')
                                                            : undefined
                                                    }
                                                    value={
                                                        key === 'max' && tier.unlimited
                                                            ? ''
                                                            : tier[key]
                                                    }
                                                    onChange={(e) =>
                                                        setTiers(
                                                            tiers.map((item, i) =>
                                                                i === index
                                                                    ? {
                                                                        ...item,
                                                                        [key]: e.target.value,
                                                                    }
                                                                    : item,
                                                            ),
                                                        )
                                                    }
                                                    className={inputClass}
                                                />
                                            </label>
                                        ))}
                                        <div className="mb-1.5">
                                            <LogisticsRemoveButton
                                                label={`${tr('Xóa')} ${index + 1}`}
                                                onClick={() =>
                                                    setTiers(tiers.filter((_, i) => i !== index))
                                                }
                                            />
                                        </div>
                                        {index === tiers.length - 1 && (
                                            <label className="col-span-full flex items-center gap-2 text-sm font-medium">
                                                <input
                                                    type="checkbox"
                                                    checked={tier.unlimited}
                                                    className="size-4 accent-store-green"
                                                    onChange={(e) =>
                                                        setTiers(
                                                            tiers.map((item, i) =>
                                                                i === index
                                                                    ? {
                                                                          ...item,
                                                                          unlimited:
                                                                              e.target.checked,
                                                                      }
                                                                    : item,
                                                            ),
                                                        )
                                                    }
                                                />
                                                {tr('Không giới hạn số lượng tối đa')}
                                            </label>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                        {step === 3 && (
                            <div className="mt-5 space-y-4 text-sm">
                                <div className="rounded-lg border border-store-line bg-white p-4 sm:flex sm:items-start sm:gap-5">
                                    <div className="mb-4 w-full shrink-0 sm:mb-0 sm:w-36">
                                        <p className="mb-2 text-xs font-semibold text-store-muted">{tr('Ảnh sản phẩm')}</p>
                                        <div className="grid aspect-square w-full place-items-center overflow-hidden rounded-lg border border-store-line bg-store-cream">
                                            {imagePreview ? (
                                                <img src={imagePreview} alt={tr('Ảnh sản phẩm')} className="h-full w-full object-contain" />
                                            ) : (
                                                <div className="flex flex-col items-center gap-2 p-3 text-center text-xs text-store-muted">
                                                    <ImagePlus size={24} aria-hidden="true" />
                                                    {tr('Chưa có ảnh sản phẩm')}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="min-w-0 flex-1 break-words">
                                    <p className="font-semibold">{tr('Thông tin cơ bản')}</p>
                                    <p className="mt-2">
                                        {values.nameVi || tr('Chưa nhập tên')} ·{' '}
                                        {values.sku || tr('Chưa nhập SKU')}
                                    </p>
                                    <p className="mt-1 text-store-muted">
                                        {tr('Danh mục:') + ' '}
                                        {categoryName(categories) || tr('Chưa chọn')}{' '}
                                        {tr('· Thương hiệu:')}{' '}
                                        {brands.find((brand) => brand.id === values.brand)?.name ||
                                            tr('Chưa chọn')}
                                    </p>
                                    </div>
                                </div>
                                <div className="rounded-lg bg-store-cream p-4">
                                    <p className="font-semibold">{tr('Chi tiết sản phẩm')}</p>
                                    <p className="mt-2">
                                        {tr('Quy cách đóng gói:') + ' '}
                                        {values.specVi || tr('Chưa nhập')} {tr('· Xuất xứ:')}{' '}
                                        {values.origin || tr('Chưa nhập')}
                                    </p>
                                    <p className="mt-1 text-store-muted">
                                        {(values.originDetailVi || values.originDetailEn) && <span className="block break-words">{english ? 'Origin: ' : 'Nguồn gốc: '}{(english ? values.originDetailEn : values.originDetailVi) || values.originDetailVi || values.originDetailEn}</span>}
                                {(values.complianceVi || values.complianceEn) && <span className="block break-words">{english ? 'Food safety & VAT: ' : 'An toàn thực phẩm và VAT: '}{(english ? values.complianceEn : values.complianceVi) || values.complianceVi || values.complianceEn}</span>}
                                {tr('Bảo quản:') + ' '}
                                        {storageText(staffLang) || tr('Chưa nhập')}
                                    </p>
                                    <p className="mt-1 text-store-muted">
                                        {tr('Quy cách bán:') + ' '}
                                        {values[staffLang === 'vi' ? 'sellingSpecVi' : 'sellingSpecEn'] || tr('Chưa nhập')}{' '}
                                        {tr('· Nhà phân phối:')}{' '}
                                        {distributors.find((item) => item.id === values.distributor)
                                            ?.name || tr('Chưa chọn')}
                                    </p>
                                    <p className="mt-1 text-store-muted">
                                        {tr('Thông tin dinh dưỡng:') + ' '}
                                        {`${nutrition.rows.length} ${tr('thành phần')} · ${nutrition.basis}`}
                                    </p>
                                </div>
                                <div className="rounded-lg bg-store-cream p-4">
                                    <p className="font-semibold">{tr('Giá & bán hàng')}</p>
                                    <p className="mt-2">
                                        {tr('Giá:')}{' '}
                                        {values.price
                                            ? `${Number(values.price).toLocaleString('vi-VN')} đ`
                                            : tr('Chưa nhập')}{' '}
                                        · VAT: {values.vat ? `${values.vat}%` : tr('Chưa nhập')}{' '}
                                        {tr('· Đơn vị:') + ' '}
                                        {unitNames[values.unit] || tr('Chưa chọn')}
                                    </p>
                                    <p className="mt-1 text-store-muted">
                                        {tiers.length} {tr('bậc giá sỉ') + ' '}
                                    </p>
                                </div>
                                <p className="rounded-lg border border-store-line p-4 text-store-muted">
                                    {tr(
                                        editing ? 'Sản phẩm sẽ giữ nguyên trạng thái hiện tại.' : 'Sản phẩm sẽ được tạo ở trạng thái nháp và chưa đăng bán.',
                                    ) + ' '}
                                </p>
                            </div>
                        )}
                        {error && (
                            <p
                                role="alert"
                                className="mt-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700"
                            >
                                {error}
                            </p>
                        )}
                        <div className="mt-7 flex items-center justify-between border-t border-store-line pt-5">
                            <Button
                                type="button"
                                disabled={busy}
                                onClick={() => (step ? go(step - 1) : askExit(onClose))}
                                variant="outline" size="lg"
                            >
                                <ArrowLeft size={16} /> {step ? tr('Quay lại') : tr('Đóng')}
                            </Button>
                            {step < 3 ? (
                                <Button
                                    type="button"
                                    disabled={busy || !!pendingHelper}
                            onClick={() => go(step + 1)}
                                    variant="secondary" size="lg"
                                >
                                    {tr('Tiếp tục') + ' '}
                                    <ArrowRight size={16} />
                                </Button>
                            ) : (
                                <Button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void createProduct()}
                                    variant="secondary" size="lg"
                                >
                                    <PackagePlus size={16} />{' '}
                                    {busy ? tr(editing ? 'Đang lưu...' : 'Đang tạo...') : tr(editing ? 'Lưu thay đổi' : 'Tạo sản phẩm nháp')}
                                </Button>
                            )}
                        </div>
                    </section>
                </>
            )}
            {cropSource && (
                <PromotionImageCropper src={cropSource.url} originalName={cropSource.name} kind="product"
                                       onCancel={() => setCropSource(null)}
                                       onApply={(file) => {
                                           setImage(file);
                                           setImagePreview(URL.createObjectURL(file));
                                           setCropSource(null);
                                       }} />
            )}
        </div>
    );
}
