// Hỗ trợ dữ liệu cũ trước V78. Giữ nguyên mã DB đã cấp, kể cả mã dài hơn do trùng đuôi.
const legacyNumber = /^(?:ORD-|PKG-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function displayReference(number: string, prefix: 'ORD' | 'PKG') {
    if (!legacyNumber.test(number)) return number;
    return `${prefix}-${number.slice(-8).toUpperCase()}`;
}
