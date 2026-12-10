import type { ConfirmationRequest } from '@/types/ecommerce/confirmation';
import { createContext, useContext } from 'react';



export const ExecutiveConfirmationContext = createContext<ConfirmationRequest | null>(null);

export function useExecutiveConfirmation() {
    const confirm = useContext(ExecutiveConfirmationContext);
    if (!confirm) throw new Error('ExecutiveConfirmationProvider is required');
    return confirm;
}
