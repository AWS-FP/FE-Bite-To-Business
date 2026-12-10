export type ConfirmationOptions = {
    danger?: boolean;
    title?: string;
    reasonLabel?: string;
};

export type ConfirmationRequest = (
    message: string,
    action: (reason: string) => unknown | Promise<unknown>,
    options?: ConfirmationOptions,
) => Promise<boolean>;
