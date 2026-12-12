import StatusBadge from '@/components/common/StatusBadge';
import { useTranslation } from 'react-i18next';
import type { RegistrationStatus } from '@/types/admin/auth';
import type { RegistrationResponse } from '@/types/admin/registration';
import AdminIcon from './AdminIcon';

export function ReviewBadge({ status }: { status: RegistrationStatus }) {
    const { t } = useTranslation('admin');

    return <StatusBadge status={status}>{t(`status.${status}`)}</StatusBadge>;
}

export function ActivationBadge({ registration }: { registration: RegistrationResponse }) {
    const { t } = useTranslation('admin');

    if (registration.activatedAt) {
        return (
            <StatusBadge tone="success">
                <AdminIcon name="activated" />
                {t('activation.active')}
            </StatusBadge>
        );
    }

    if (registration.status !== 'AWAITING_ACTIVATION') {
        return <StatusBadge tone="neutral">{t('activation.inactive')}</StatusBadge>;
    }

    if (registration.otpDeliveryState === 'QUEUED') {
        return <StatusBadge tone="info">{t('activation.otpSending')}</StatusBadge>;
    }

    if (registration.otpDeliveryState === 'UNCONFIRMED') {
        return <StatusBadge tone="warning">{t('activation.otpUnconfirmed')}</StatusBadge>;
    }

    if (registration.otpDeliveryState === 'VERIFIED') {
        return <StatusBadge tone="success">{t('activation.otpVerified')}</StatusBadge>;
    }

    if (registration.otpSentAt) {
        return (
            <StatusBadge tone="warning">
                <AdminIcon name="waiting" />
                {t('activation.waiting')}
            </StatusBadge>
        );
    }

    return (
        <StatusBadge tone="danger">
            <AdminIcon name="otp-failed" />
            {t('activation.otpFailed')}
        </StatusBadge>
    );
}
