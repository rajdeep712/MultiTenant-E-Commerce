import { StoreOrdersPage } from "@/components/storefront/orders/store-orders-page";

export default async function StoreOrderDetailRoute({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return <StoreOrdersPage orderNumber={orderNumber} />;
}
