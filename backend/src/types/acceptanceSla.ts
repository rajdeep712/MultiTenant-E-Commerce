export type OrderAcceptanceSlaJobKind = "REMINDER" | "AUTO_CANCEL";

export interface OrderAcceptanceSlaJob {
  orderId: string;
  kind: OrderAcceptanceSlaJobKind;
}
