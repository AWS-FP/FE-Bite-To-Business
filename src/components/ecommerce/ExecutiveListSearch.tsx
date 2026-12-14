import SearchInput from '@/components/common/SearchInput';
import type { ComponentProps } from 'react';

export default function ExecutiveListSearch(props: ComponentProps<typeof SearchInput>) {
    return <SearchInput maxLength={100} {...props} />;
}
