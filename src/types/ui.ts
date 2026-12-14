import type { ReactNode } from "react";

export interface PageNavCrumb {
    label: ReactNode;
    /** Route to go to. The last crumb has no `to`: it is the current page. */
    to?: string;
}

export type StatusTone = 'success' | 'warning' | 'info' | 'danger' | 'neutral';

export type ExecutiveSelectOption = { value: string; label: string };
