import { Search, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { KeyboardEventHandler } from 'react';

interface SearchInputProps {
    value?: string;
    defaultValue?: string;
    onChange?: (value: string) => void;
    name?: string;
    id?: string;
    label: string;
    placeholder: string;
    maxLength?: number;
    disabled?: boolean;
    className?: string;
    onKeyDown?: KeyboardEventHandler<HTMLInputElement>;
}

/** UI only: the caller owns submit/debounce, pagination and query state. */
export default function SearchInput({ value: controlledValue, defaultValue = '', onChange, name, id, label, placeholder, maxLength,
    disabled = false, className = '', onKeyDown }: SearchInputProps) {
    const [draft, setDraft] = useState(defaultValue);
    const value = controlledValue ?? draft;
    function change(next: string) {
        if (controlledValue === undefined) setDraft(next);
        onChange?.(next);
    }
    const { i18n } = useTranslation();
    const english = i18n.resolvedLanguage?.startsWith('en');
    return (
        <div className={`flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border border-solid border-store-line bg-white px-3 transition-colors focus-within:border-store-sage ${disabled ? 'opacity-50' : ''} ${className}`}>
            <Search size={18} className="shrink-0 text-store-sage" aria-hidden="true" />
            <input type="search" name={name} id={id} value={value} maxLength={maxLength} disabled={disabled} autoComplete="off"
                onChange={event => change(event.target.value)} onKeyDown={onKeyDown}
                aria-label={label} placeholder={placeholder}
                className="store-search-input h-full min-w-0 flex-1 appearance-none !border-0 !bg-transparent p-0 text-sm font-normal text-store-ink !outline-none !shadow-none placeholder:text-store-muted" />
            {value && <button type="button" disabled={disabled} onClick={() => change('')}
                aria-label={english ? 'Clear search' : 'Xóa tìm kiếm'}
                className="grid size-7 shrink-0 place-items-center rounded-md !border-0 !bg-transparent text-store-muted !outline-none !shadow-none hover:!bg-surface-green focus-visible:!bg-surface-green"><X size={16} aria-hidden="true" /></button>}
        </div>
    );
}
