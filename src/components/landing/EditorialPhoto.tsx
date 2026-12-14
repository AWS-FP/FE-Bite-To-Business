import { useState, type ImgHTMLAttributes } from 'react';
import { useCatalogQuery } from '@/hooks/customer/useCatalogQuery';
import { getStorefrontMedia, type EditorialPhotoKey } from '@/services/customer/homeService';

export type { EditorialPhotoKey };

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onError'> & {
    photo: EditorialPhotoKey;
};

export default function EditorialPhoto({ photo, alt = '', loading = 'lazy', ...props }: Props) {
    const { data } = useCatalogQuery({
        queryKey: ['storefront-media'],
        queryFn: ({ signal }) => getStorefrontMedia(signal),
        staleTime: 300_000,
    });
    const src = data?.[photo];

    if (!src) return null;
    return <Photo key={src} {...props} src={src} alt={alt} loading={loading} />;
}

function Photo(props: ImgHTMLAttributes<HTMLImageElement>) {
    const [failed, setFailed] = useState(false);
    if (failed) return null;
    return <img {...props} onError={() => setFailed(true)} />;
}
