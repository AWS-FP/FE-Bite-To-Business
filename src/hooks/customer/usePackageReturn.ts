import { isAxiosError } from 'axios';
import { useState } from 'react';
import { requestPackageReturn, saveRefundAccount } from '@/services/customer/packageReturnService';

const EMPTY_FORM = { reason: '', bank: '', accountNumber: '', accountName: '' };

/**
 * Form cho một package, hai chế độ:
 * - 'return': trả package đã giao (lý do + tài khoản nhận tiền).
 * - 'refund': kiện quá hạn giao, chỉ nhập tài khoản nhận tiền hoàn.
 * Gửi xong thì gọi onDone để tải lại đơn.
 */
export function usePackageReturn(orderId: string | undefined, onDone: () => void) {
    const [packageId, setPackageId] = useState<string | null>(null);
    const [mode, setMode] = useState<'return' | 'refund'>('return');
    const [form, setForm] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const accountValid = /^[0-9]{1,34}$/.test(form.accountNumber.trim());
    const formValid =
        (mode === 'refund' || !!form.reason.trim()) && !!form.bank.trim() && accountValid && !!form.accountName.trim();

    function open(id: string, nextMode: 'return' | 'refund' = 'return') {
        setPackageId(id);
        setMode(nextMode);
        setForm(EMPTY_FORM);
        setError('');
        setNotice('');
    }

    function updateField(field: keyof typeof EMPTY_FORM, value: string) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    async function submit() {
        if (!orderId || !packageId || !formValid || submitting) return;
        setSubmitting(true);
        setError('');
        const account = {
            bank: form.bank.trim(),
            accountNumber: form.accountNumber.trim(),
            accountName: form.accountName.trim(),
        };
        try {
            if (mode === 'refund') {
                await saveRefundAccount(orderId, packageId, account);
                setNotice('Đã lưu tài khoản nhận hoàn tiền. Admin sẽ chuyển khoản và báo cho bạn khi hoàn xong.');
            } else {
                await requestPackageReturn(orderId, packageId, { reason: form.reason.trim(), ...account });
                setNotice('Đã gửi yêu cầu trả hàng. Admin sẽ xem xét và gửi kết quả qua email.');
            }
            setPackageId(null);
            onDone();
        } catch (err) {
            const status = isAxiosError(err) ? err.response?.status : undefined;
            if (mode === 'refund') {
                setError('Không lưu được tài khoản (có thể kiện đã được hoàn tiền). Vui lòng tải lại trang và thử lại.');
                return;
            }
            setError(
                status === 409
                    ? 'Kiện này không còn trả được (đã quá 24 giờ sau khi giao hoặc đã có yêu cầu trả hàng).'
                    : 'Không gửi được yêu cầu trả hàng. Vui lòng kiểm tra thông tin và thử lại.',
            );
        } finally {
            setSubmitting(false);
        }
    }

    return { packageId, mode, open, close: () => setPackageId(null), form, updateField, accountValid, formValid, submitting, error, notice, submit };
}
