import { useTranslation } from 'react-i18next';

export default function useIntroCopy() {
    const { i18n } = useTranslation('storefront');
    const english = i18n.resolvedLanguage?.startsWith('en');
    return (vi: string, en: string) => english ? en : vi;
}
