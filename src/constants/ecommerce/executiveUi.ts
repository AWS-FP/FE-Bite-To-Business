import { buttonClasses } from '@/constants/buttonUi';
import { selectUi } from '@/constants/selectUi';

// Lớp Tailwind dùng chung cho các màn hình E-commerce.
export const executiveUi = {
    card: 'overflow-hidden rounded-xl border border-[#d9d7cc] bg-white shadow-[0_3px_0_rgba(16,52,39,0.04)]',
    input: 'h-11 w-full rounded-xl border border-[#c4d7c8] bg-[#f8fbf6] px-3 text-sm text-[#173f30] border-solid outline-none focus:!outline-none focus:!shadow-none focus:border-[#146b4b]',
    ...selectUi,
    button: buttonClasses('secondary'),
    secondary: buttonClasses('outline'),
    muted: 'text-sm leading-6 text-[#6b7972]',
    table: 'w-full min-w-[660px] border-collapse text-left text-sm',
    th: 'border-b border-[#e3e7df] bg-[#f7f9f3] px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-[#62746a]',
    td: 'border-b border-[#edf0ea] px-5 py-4 align-middle',
};
