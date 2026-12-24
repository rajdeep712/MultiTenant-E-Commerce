import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getInitials,
} from "@/lib/format";
import type { OrderDetail, OrderStoreAddress } from "@/lib/dashboard-types";

const addressLines = (address: OrderStoreAddress | null): string[] => {
  if (!address) return [];

  const cityState = [address.city, address.state].filter(Boolean).join(", ");
  const pinCountry = [address.pincode, address.country]
    .filter(Boolean)
    .join(" ");

  return [address.line1, address.area, cityState, pinCountry].filter(
    (line): line is string => Boolean(line),
  );
};

const shippingLines = (order: OrderDetail): string[] => {
  const address = order.shippingAddress ?? {};

  const cityState = [address.city, address.state].filter(Boolean).join(", ");
  const pinCountry = [address.pincode, address.country]
    .filter(Boolean)
    .join(" ");

  return [address.line1, address.area, cityState, pinCountry].filter(
    (line): line is string => Boolean(line),
  );
};

const paymentLabel = (order: OrderDetail): string => {
  const address = order.shippingAddress ?? {};
  return address.name || order.buyer.name;
};

const paymentReference = (order: OrderDetail): string =>
  order.payment.reference ?? order.payment.gatewayOrderId ?? "-";

export function OrderInvoice({ data }: { data: OrderDetail }) {
  const store = data.store;
  const storeAddress = addressLines(store.address);
  const customerAddress = shippingLines(data);
  const contactLine = [store.email, store.phone].filter(Boolean).join(" | ");
  const buyerPhone = data.shippingAddress?.phone ?? data.buyer.phone;

  return (
    <div className="mx-auto w-full max-w-[210mm] bg-white px-6 py-7 text-slate-900 shadow-xl ring-1 ring-slate-200 sm:px-10 sm:py-10">
      <div className="flex flex-col gap-6 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 gap-3">
          {store.logo ? (
            <img
              src={store.logo}
              alt={store.name}
              className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">
              {getInitials(store.name)}
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {store.name}
            </h1>
            {store.legalName !== store.name && (
              <p className="mt-0.5 text-[11px] font-medium text-slate-600">
                {store.legalName}
              </p>
            )}
            <div className="mt-1.5 space-y-0.5 text-[10px] leading-4 text-slate-500">
              {storeAddress.map((line, index) => (
                <p key={`${line}-${index}`}>{line}</p>
              ))}
              {contactLine && <p>{contactLine}</p>}
              {store.gstNumber && (
                <p className="font-medium text-slate-600">
                  GSTIN: {store.gstNumber}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="shrink-0 sm:text-right">
          <p className="text-2xl font-bold tracking-[0.18em] text-slate-900">
            INVOICE
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            {data.orderNumber}
          </p>
          <div className="mt-3 text-[10px] text-slate-500">
            <p>
              <span className="font-medium text-slate-700">Invoice date:</span>{" "}
              {formatDate(data.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 border-b border-slate-200 py-6 sm:grid-cols-2">
        <section>
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Billed to
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-900">
            {paymentLabel(data)}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">{data.buyer.email}</p>
          {buyerPhone && (
            <p className="text-[11px] text-slate-600">{buyerPhone}</p>
          )}
          <div className="mt-1.5 space-y-0.5 text-[11px] leading-4 text-slate-500">
            {customerAddress.map((line, index) => (
              <p key={`${line}-${index}`}>{line}</p>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Payment details
          </p>
          <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[11px]">
            <span className="text-slate-500">Method</span>
            <span className="text-right font-medium text-slate-800">
              {data.payment.method?.toUpperCase() ?? "-"}
            </span>
            <span className="text-slate-500">Reference</span>
            <span className="break-all text-right font-mono text-[10px] text-slate-700">
              {paymentReference(data)}
            </span>
            {data.payment.paidAt && (
              <>
                <span className="text-slate-500">Paid on</span>
                <span className="text-right font-medium text-slate-800">
                  {formatDateTime(data.payment.paidAt)}
                </span>
              </>
            )}
          </div>
        </section>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[9px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3 text-center">Qty</th>
              <th className="px-4 py-3 text-right">Price</th>
              <th className="px-4 py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">
                    {item.productTitle ?? item.name}
                  </p>
                  {item.productTitle && item.name !== item.productTitle && (
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      {item.name}
                    </p>
                  )}
                  {item.brand && (
                    <p className="mt-0.5 text-[9px] text-slate-400">
                      {item.brand}
                    </p>
                  )}
                  {item.sizeLabel && (
                    <p className="mt-0.5 text-[10px] text-slate-500">
                      Size: {item.sizeLabel}
                    </p>
                  )}
                  {item.sku && (
                    <p className="mt-1 font-mono text-[9px] text-slate-400">
                      SKU: {item.sku}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 text-center text-slate-700">
                  {item.quantity}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right text-slate-600">
                  {formatCurrency(item.unitPrice)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900">
                  {formatCurrency(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-xs">
          <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-slate-400">
            Notes
          </p>
          <p className="mt-1.5 text-[10px] leading-5 text-slate-500">
            {data.notes?.trim() || "Thank you for shopping with us."}
          </p>
        </div>

        <div className="w-full sm:w-72">
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-medium text-slate-800">
                {formatCurrency(data.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Shipping</span>
              <span className="font-medium text-slate-800">
                {formatCurrency(data.shippingAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Tax</span>
              <span className="font-medium text-slate-800">
                {formatCurrency(data.taxAmount)}
              </span>
            </div>
            {data.discountAmount > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Discount</span>
                <span className="font-medium text-emerald-700">
                  - {formatCurrency(data.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-200 pt-2">
              <span className="text-sm font-semibold text-slate-900">
                Total
              </span>
              <span className="text-base font-bold text-slate-900">
                {formatCurrency(data.totalAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 border-t border-slate-200 pt-4 text-[9px] leading-4 text-slate-400">
        <p>
          This is a computer-generated invoice and does not require a
          signature.
        </p>
        <p className="mt-1">
          {store.name} | {store.slug}
        </p>
      </div>
    </div>
  );
}
