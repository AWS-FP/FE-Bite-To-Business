/** Form trả hàng; tiền hàng được Admin hoàn thủ công vào tài khoản này. */
export interface PackageReturnRequest {
    reason: string;
    bank: string;
    accountNumber: string;
    accountName: string;
}
