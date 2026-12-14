import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { displayReference } from '@/utils/orderReference';

export default function OrderReference({ number }: { number: string }) {
    const { i18n } = useTranslation();
    const en = i18n.resolvedLanguage?.startsWith('en');
    const [result, setResult] = useState<'idle' | 'copied' | 'manual'>('idle');
    const code = displayReference(number, 'ORD');
    const copyLabel = en ? 'Copy full order number' : 'Sao chép mã đơn đầy đủ';

    useEffect(() => {
        if (result !== 'copied') return;
        const timer = window.setTimeout(() => setResult('idle'), 2000);
        return () => window.clearTimeout(timer);
    }, [result]);

    async function copyNumber() {
        try {
            await navigator.clipboard.writeText(number);
            setResult('copied');
        } catch {
            setResult('manual');
        }
    }

    return (
        <span className="inline-flex max-w-full flex-wrap items-center gap-2 align-middle">
            <button
                type="button"
                onClick={copyNumber}
                title={copyLabel}
                aria-label={`${copyLabel} (${code})`}
                className="inline-flex max-w-full cursor-pointer items-center gap-2 rounded-lg border border-store-green/20 bg-surface-green px-2.5 py-1.5 font-mono text-sm font-bold tracking-wide text-store-green hover:border-store-green focus-visible:outline-2"
            >
                <span className="break-all">{code}</span>
                {result === 'copied' ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
            </button>
            <span role="status" className="text-xs font-medium text-store-green empty:hidden">
                {result === 'copied' && (en ? 'Copied' : 'Đã sao chép')}
                {result === 'manual' && <span className="select-all break-all">{number}</span>}
            </span>
        </span>
    );
}
