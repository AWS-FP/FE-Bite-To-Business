import type { ReactNode } from 'react';
import type { TranslationField, TranslationLanguage } from '@/types/logistics/translation';

// Hằng số và hàm thuần dùng cho form tạo/sửa sản phẩm kho (ProductCreateWizard).

export const inputClass =
    'mt-2 w-full rounded border border-black/40 bg-white px-3 py-3 text-sm font-normal text-black outline-none focus:border-black focus:ring-0 read-only:bg-store-cream disabled:bg-store-cream';

// Các cặp ô song ngữ: AI gợi ý bản dịch từ ô đã nhập sang ô còn lại.
export const BILINGUAL_FIELDS: [string, TranslationField][] = [
    ['name', 'NAME'],
    ['description', 'DESCRIPTION'],
    ['spec', 'SPEC'],
    ['storage', 'STORAGE'],
    ['sellingSpec', 'TECHNICAL'],
];
export const bilingual: Record<
    string,
    { counterpart: string; lang: TranslationLanguage; field: TranslationField }
> = Object.fromEntries(
    BILINGUAL_FIELDS.flatMap(([base, field]) => [
        [`${base}Vi`, { counterpart: `${base}En`, lang: 'vi', field }],
        [`${base}En`, { counterpart: `${base}Vi`, lang: 'en', field }],
    ]),
);

export type Suggestion = {
    status: 'loading' | 'ready' | 'error';
    sourceText: string;
    text?: string;
    error?: string;
};

export type Lang = TranslationLanguage;

// Nhãn "Quy cách bán" trong chuỗi technical_content; trang sản phẩm tách chuỗi này thành một dòng của bảng.
export const SELLING_SPEC_LABEL: Record<Lang, string> = { vi: 'Quy cách bán', en: 'Selling spec' };

// Kiểm tra số thập phân theo @Digits(integer, fraction) của BE. Number() có thể trả dạng 1e-7 nên đọc chuỗi staff nhập.
export function fitsDigits(raw: string | undefined, integer: number, fraction: number): boolean {
    const value = (raw ?? '').trim();
    const match = /^(\d+)(?:\.(\d*))?$/.exec(value);
    if (!match) return false;
    const whole = match[1].replace(/^0+(?=\d)/, '');
    return whole.length <= integer && (match[2] ?? '').length <= fraction;
}

// Thể tích lưu bằng cm³ (V67, NUMERIC(14,2)); tự làm tròn 2 số lẻ.
export function roundVolume(raw: string | undefined): number {
    const value = Number((raw ?? '').trim());
    return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
}

// Thể tích (cm³) gợi ý từ kích thước D × R × C (cm).
export function volumeFromDimensions(length?: string, width?: string, height?: string): string {
    const cm3 = Math.round(Number(length) * Number(width) * Number(height) * 100) / 100;
    return Number.isFinite(cm3) && cm3 > 0 ? String(cm3) : '';
}

// Ô văn bản tự do tối đa 150 chữ (đếm theo khoảng trắng) để đoạn hiển thị không phá bố cục.
export const MAX_TEXT_WORDS = 150;
export const FREE_TEXT_FIELDS: Record<number, string[]> = {
    0: ['descriptionVi', 'descriptionEn', 'note'],
    1: ['storageVi', 'storageEn', 'originDetailVi', 'originDetailEn', 'complianceVi', 'complianceEn'],
};
export function countWords(text: string | undefined): number {
    return text?.trim() ? text.trim().split(/\s+/).length : 0;
}

// Tô đỏ dấu * của ô bắt buộc, kể cả khi nhãn đã được dịch.
export function requiredLabel(text: string): ReactNode {
    const parts = text.split(' *');
    return parts.flatMap((part, i) =>
        i < parts.length - 1
            ? [
                part,
                <span key={i} className="text-red-600">
                      {' '}
                    *
                  </span>,
            ]
            : [part],
    );
}
