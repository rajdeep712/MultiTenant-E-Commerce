export interface CashfreeVendorBankDetails {
  account_number: string;
  account_holder: string;
  ifsc: string;
}

export interface CashfreeVendorKycDetails {
  account_type: "INDIVIDUAL" | "BUSINESS";
  business_type?: string;
  pan?: string;
  gst?: string;
  cin?: string;
}

export interface CashfreeCreateVendorRequest {
  vendor_id: string;
  status: "ACTIVE";
  name: string;
  email: string;
  phone: string;
  verify_account: boolean;
  dashboard_access: boolean;
  schedule_option: number;
  bank: CashfreeVendorBankDetails;
  kyc_details: CashfreeVendorKycDetails;
}

export interface CashfreeScheduleOption {
  settlement_schedule_message?: string;
  schedule_id?: number;
  merchant_default?: boolean;
}

export interface CashfreeVendorResponse {
  vendor_id: string;
  status: string;
  name?: string;
  email?: string;
  phone?: number | string;
  schedule_option?: CashfreeScheduleOption;
  kyc_details?: CashfreeVendorKycDetails;
  dashboard_access?: boolean;
  bank_details?: string | null;
}

export interface CashfreeErrorResponse {
  message?: string;
  code?: string;
  type?: string;
  help?: string;
}
