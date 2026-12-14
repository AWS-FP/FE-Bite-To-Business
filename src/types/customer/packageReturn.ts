/** Form trả hàng; tiền hàng được Admin hoàn thủ công vào tài khoản này. */
export interface PackageReturnRequest {
    reason: string;
    bank: string;
    accountNumber: string;
    accountName: string;
}

/** Tài khoản nhận tiền hoàn cho kiện quá hạn giao. */
export type RefundAccountRequest = Omit<PackageReturnRequest, 'reason'>;
