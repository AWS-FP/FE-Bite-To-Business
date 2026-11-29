import Pagination from '@/components/common/Pagination';
import { useTranslation } from 'react-i18next';

interface PaginationBarProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    onPageChange: (page: number) => void;
}

export default function SectionPaginationBar({
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    onPageChange,
}: PaginationBarProps) {
    const { t } = useTranslation('storefront');
    const hasItems = totalItems > 0 && totalPages > 0;
    const lastPage = Math.max(1, Math.trunc(totalPages));
    const page = Math.min(lastPage, Math.max(1, Math.trunc(currentPage)));
    const firstItem = hasItems ? (page - 1) * pageSize + 1 : 0;
    const lastItem = hasItems ? Math.min(page * pageSize, totalItems) : 0;
    return (
        <div
            aria-label={t('homePage.paginationLabel')}
            className="mt-8 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-0 border-t border-solid border-store-ink/15 pt-4 text-xs text-store-ink"
        >
            <p className="m-0 font-medium text-store-muted">
                {t('homePage.paginationShowing', {
                    first: firstItem,
                    last: lastItem,
                    total: totalItems,
                })}
            </p>

            {hasItems && <Pagination page={page - 1} totalPages={lastPage} onPageChange={next => onPageChange(next + 1)} ariaLabel={t('homePage.choosePage')} className="!py-0" />}
        </div>
    );
}
