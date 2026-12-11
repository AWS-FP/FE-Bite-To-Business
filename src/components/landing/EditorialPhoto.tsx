import { useState } from 'react';
import { useCatalogQuery } from '@/hooks/customer/useCatalogQuery';
import { getStorefrontMedia, type EditorialPhotoKey } from '@/services/customer/homeService';

type Props = {
    photo: EditorialPhotoKey;
    alt?: string;
    loading?: 'lazy' | 'eager';
    className?: string;
};

export default function EditorialPhoto({ photo, alt = '', loading = 'lazy', className }: Props) {
    const { data } = useCatalogQuery({
        queryKey: ['storefront-media'],
        queryFn: ({ signal }) => getStorefrontMedia(signal),
        staleTime: 300_000,
    });
    const src = data?.[photo];
    const [failedUrl, setFailedUrl] = useState<string>();
    if (!src || src === failedUrl) return null;

    return <img src={src} alt={alt} loading={loading} decoding="async" className={className} onError={() => setFailedUrl(src)} />;
}
