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

export interface CashfreeVendorSplit {
  vendor_id: string;
  amount: number;
  percentage?: number;
}

export interface CashfreeCustomerDetails {
  customer_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
}

export interface CashfreeCreateOrderRequest {
  order_id: string;
  order_amount: number;
  order_currency: "INR";
  customer_details: CashfreeCustomerDetails;
  order_meta?: {
    return_url?: string;
    notify_url?: string;
    payment_methods?: string;
  };
  order_note?: string;
  order_expiry_time?: string;
  order_splits?: CashfreeVendorSplit[];
  order_tags?: Record<string, string>;
}

export interface CashfreeOrderResponse {
  cf_order_id?: string | number;
  order_id: string;
  order_amount: number;
  order_currency: string;
  order_status: "ACTIVE" | "PAID" | "EXPIRED" | string;
  payment_session_id?: string;
  order_meta?: { return_url?: string; notify_url?: string };
  order_splits?: CashfreeVendorSplit[];
  created_at?: string;
  customer_details?: CashfreeCustomerDetails;
}

export interface CashfreePaymentEntity {
  cf_payment_id?: string | number;
  payment_status?: string;
  payment_amount?: number;
  payment_currency?: string;
  payment_message?: string;
  payment_time?: string;
  bank_reference?: string;
  auth_id?: string | null;
  payment_method?: Record<string, unknown> | null;
  payment_group?: string;
}

export interface CashfreeCreateRefundRequest {
  refund_id: string;
  refund_amount: number;
  refund_note?: string;
  refund_speed?: "STANDARD" | "INSTANT";
  refund_splits?: CashfreeVendorSplit[];
}

export interface CashfreeRefundEntity {
  cf_refund_id?: string | number;
  cf_payment_id?: string | number;
  refund_id?: string;
  order_id?: string;
  refund_amount?: number;
  refund_currency?: string;
  refund_status?: string;
  refund_note?: string;
  status_description?: string;
  refund_splits?: CashfreeVendorSplit[];
  created_at?: string;
  processed_at?: string;
}

export interface CashfreeErrorResponse {
  message?: string;
  code?: string;
  type?: string;
  help?: string;
}
