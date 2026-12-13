"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Package } from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BuyerOrder,
  BuyerOrderItem,
  BuyerOrdersPage,
  RETURN_REASONS,
  formatOrderDate,
  formatOrderDateTime,
  itemReturnOpen,
} from "@/lib/buyer-orders";
import type { StorefrontProduct } from "@/lib/storefront-types";
import { toAetherProduct, toPulseProduct } from "../product-mapper";
import { useAuthStore } from "@/stores/auth-store";
import { StorefrontChrome } from "../storefront-chrome";
import { useStorefrontContext } from "../storefront-context";
import PulseOrdersDashboard from "@/templates/pulse/pages/OrdersDashboard";
import AetherOrdersDashboard from "@/templates/aether/pages/OrdersDashboard";
import type {
  CartItem as PulseCartItem,
  Order as PulseOrder,
  OrderTimelineEvent,
  Product as PulseProduct,
} from "@/templates/pulse/types";
import type {
  CartItem as AetherCartItem,
  Order as AetherOrder,
  Product as AetherProduct,
} from "@/templates/aether/types";

type TemplateOrder = PulseOrder | AetherOrder;
type TemplateItem = PulseCartItem | AetherCartItem;
type TemplateProduct = PulseProduct | AetherProduct;

interface ReturnTarget {
  orderNumber: string;
  item: BuyerOrderItem;
}

const mapStatus = (status: string): PulseOrder["status"] => {
  switch (status) {
    case "SHIPPED":
      return "Shipped";
    case "DELIVERED":
      return "Delivered";
    case "CANCELLED":
      return "Cancelled";
    case "RETURNED":
      return "Returned";
    default:
      return "Processing";
  }
};

const readString = (
  source: Record<string, unknown> | null,
  key: string,
): string => {
  const value = source?.[key];
  return typeof value === "string" ? value : "";
};

const mapAddress = (source: Record<string, unknown> | null) => {
  const streetLine = [readString(source, "line1"), readString(source, "area")]
    .filter(Boolean)
    .join(", ");
  const regionLine = [readString(source, "city"), readString(source, "state")]
    .filter(Boolean)
    .join(", ");

  return {
    fullName: readString(source, "name"),
    email: readString(source, "email"),
    addressLine: [streetLine, regionLine].filter(Boolean).join(", "),
    city: readString(source, "city"),
    postalCode: readString(source, "pincode"),
    country: readString(source, "country") || "India",
  };
};

const mapTimeline = (order: BuyerOrder): OrderTimelineEvent[] => {
  if (order.timeline.length > 0) {
    return order.timeline.map((step) => ({
      status: step.label,
      date: step.at ? formatOrderDateTime(step.at) : "",
      description: step.detail ?? "",
      completed: step.state !== "UPCOMING",
    }));
  }

  return [
    {
      status: mapStatus(order.status),
      date: formatOrderDate(order.createdAt),
      description: "Order placed",
      completed: true,
    },
  ];
};

const fallbackProduct = (item: BuyerOrderItem): StorefrontProduct => ({
  id: item.productSlug ?? item.slug ?? item.id,
  slug: item.productSlug ?? item.slug ?? item.id,
  name: item.name,
  price: item.unitPrice,
  originalPrice: item.unitPrice,
  discount: 0,
  rating: 0,
  reviewCount: 0,
  category: "",
  image: item.image,
  hoverImage: item.image,
  images: item.image ? [item.image] : [],
  description: null,
  inStock: true,
  variants: [],
});

const buildItems = (
  order: BuyerOrder,
  template: string,
  catalog: StorefrontProduct[],
): TemplateItem[] =>
  order.items.map((item) => {
    const source =
      catalog.find(
        (product) => product.slug === (item.productSlug ?? item.slug ?? ""),
      ) ?? fallbackProduct(item);
    const product = (
      template === "aether" ? toAetherProduct(source) : toPulseProduct(source)
    ) as TemplateProduct;
    const variantLabel = item.variantName || "Default";

    const cartItem = {
      id: item.id,
      productId: product.id,
      product,
      quantity: item.quantity,
      selectedVariants: { Variant: variantLabel },
      variantId: item.variantId ?? undefined,
      unitPrice: item.unitPrice,
      variantLabel,
      variantImage: item.image,
      maxQuantity: item.quantity,
      canReturn: itemReturnOpen(item),
      returnDeadline: item.returnDeadline,
      productSlug: item.productSlug ?? item.slug ?? undefined,
    };

    return cartItem as TemplateItem;
  });

const buildOrder = (
  order: BuyerOrder,
  template: string,
  catalog: StorefrontProduct[],
): TemplateOrder => {
  const common = {
    id: order.orderNumber,
    date: formatOrderDate(order.createdAt),
    status: mapStatus(order.status),
    items: buildItems(order, template, catalog),
    total: order.totalAmount,
    trackingNumber: "",
    shippingAddress: mapAddress(order.shippingAddress),
    timeline: mapTimeline(order),
    canCancel: order.canCancel,
    canReturn: order.canReturn,
  };

  return common as TemplateOrder;
};

function PageLoader({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2
        className={`h-6 w-6 animate-spin ${
          dark ? "text-[#60564C]" : "text-gray-400"
        }`}
      />
    </div>
  );
}

function PageMessage({
  title,
  description,
  actionLabel,
  onAction,
  dark = false,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  dark?: boolean;
}) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <div
        className={`flex h-14 w-14 items-center justify-center rounded-2xl ${
          dark ? "bg-[#0B0805]/5" : "bg-gray-100"
        }`}
      >
        <Package
          className={`h-6 w-6 ${dark ? "text-[#60564C]" : "text-gray-400"}`}
        />
      </div>
      <h2
        className={`text-xl font-semibold ${
          dark ? "text-[#0B0805]" : "text-gray-900"
        }`}
      >
        {title}
      </h2>
      <p
        className={`max-w-sm text-sm ${
          dark ? "text-[#60564C]" : "text-gray-500"
        }`}
      >
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function StoreOrdersPage({ orderNumber }: { orderNumber?: string }) {
  const ctx = useStorefrontContext();
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const authLoading = useAuthStore((state) => state.isLoading);

  const [data, setData] = useState<BuyerOrdersPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [returnTarget, setReturnTarget] = useState<ReturnTarget | null>(null);
  const [returnReason, setReturnReason] = useState<string>(RETURN_REASONS[0]);
  const [returnNotes, setReturnNotes] = useState("");
  const [returning, setReturning] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<BuyerOrder | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const isAether = ctx.store.template === "aether";
  const ordersPath = `/store/${ctx.slug}/orders`;

  useEffect(() => {
    if (authLoading || isAuthenticated) return;
    router.replace(
      `/login?redirect_url=${encodeURIComponent(
        orderNumber ? `${ordersPath}/${orderNumber}` : ordersPath,
      )}&reason=orders`,
    );
  }, [authLoading, isAuthenticated, orderNumber, ordersPath, router]);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;

    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/orders", {
        params: { storeSlug: ctx.slug, page: 1, limit: 100 },
      });
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Could not load your orders.",
        );
      }
      setData(response.data.data as BuyerOrdersPage);
    } catch (loadError: any) {
      setError(
        loadError?.response?.data?.message ||
          loadError?.message ||
          "Could not load your orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [ctx.slug, isAuthenticated]);

  useEffect(() => {
    void load();
  }, [load]);

  const mappedOrders = useMemo(
    () =>
      (data?.orders ?? []).map((order) =>
        buildOrder(order, ctx.store.template, ctx.products),
      ),
    [data, ctx.store.template, ctx.products],
  );

  const visibleOrders = useMemo(
    () =>
      orderNumber
        ? mappedOrders.filter((order) => order.id === orderNumber)
        : mappedOrders,
    [mappedOrders, orderNumber],
  );

  const rawByNumber = useMemo(() => {
    const map = new Map<string, BuyerOrder>();
    for (const order of data?.orders ?? []) {
      map.set(order.orderNumber, order);
    }
    return map;
  }, [data]);

  const handleReorder = (order: TemplateOrder) => {
    let count = 0;
    for (const item of order.items) {
      if (!item.variantId) continue;
      const source = ctx.products.find(
        (product) => product.slug === (item.productSlug ?? item.product.id),
      );
      if (!source) continue;
      const product =
        ctx.store.template === "aether"
          ? toAetherProduct(source)
          : toPulseProduct(source);
      ctx.addToCart(product, item.quantity, { variantId: item.variantId });
      count += 1;
    }

    if (count === 0) {
      toast.error("These items are no longer available.");
    }
  };

  const handleCancel = (order: TemplateOrder) => {
    const source = rawByNumber.get(order.id);
    if (source) setCancelTarget(source);
  };

  const handleReturn = (order: TemplateOrder, item: TemplateItem) => {
    const source = rawByNumber
      .get(order.id)
      ?.items.find((entry) => entry.id === item.id);
    if (!source) return;
    setReturnReason(RETURN_REASONS[0]);
    setReturnNotes("");
    setReturnTarget({ orderNumber: order.id, item: source });
  };

  const submitReturn = async () => {
    if (!returnTarget || returning) return;

    setReturning(true);
    try {
      const reason = [returnReason, returnNotes.trim()]
        .filter(Boolean)
        .join(" — ");
      const response = await api.post(
        `/orders/${returnTarget.orderNumber}/items/${returnTarget.item.id}/return`,
        { reason },
      );
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Could not request a return.",
        );
      }
      toast.success("Return requested. Your refund has been started.");
      setReturnTarget(null);
      setReturnNotes("");
      await load();
    } catch (submitError: any) {
      toast.error(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "Could not request a return.",
      );
    } finally {
      setReturning(false);
    }
  };

  const submitCancel = async () => {
    if (!cancelTarget || cancelling) return;

    setCancelling(true);
    try {
      const response = await api.post(
        `/orders/${cancelTarget.orderNumber}/cancel`,
        {},
      );
      if (!response.data?.success) {
        throw new Error(
          response.data?.message || "Could not cancel this order.",
        );
      }
      toast.success("Order cancelled. Your refund has been started.");
      setCancelTarget(null);
      await load();
    } catch (submitError: any) {
      toast.error(
        submitError?.response?.data?.message ||
          submitError?.message ||
          "Could not cancel this order.",
      );
    } finally {
      setCancelling(false);
    }
  };

  const renderContent = () => {
    if (authLoading || !isAuthenticated) {
      return <PageLoader dark={isAether} />;
    }
    if (loading) {
      return <PageLoader dark={isAether} />;
    }
    if (error) {
      return (
        <PageMessage
          title="Could not load your orders"
          description={error}
          actionLabel="Try again"
          onAction={() => void load()}
          dark={isAether}
        />
      );
    }
    if (orderNumber && visibleOrders.length === 0) {
      return (
        <PageMessage
          title="Order not found"
          description="This order does not belong to this store or is no longer available."
          actionLabel="View all orders"
          onAction={() => router.push(ordersPath)}
          dark={isAether}
        />
      );
    }

    return isAether ? (
      <AetherOrdersDashboard
        orders={visibleOrders as AetherOrder[]}
        onReorder={handleReorder}
        onNavigateToShop={ctx.goShop}
        initialOrderNumber={orderNumber ?? null}
        onReturnItem={handleReturn}
        onCancelOrder={handleCancel}
      />
    ) : (
      <PulseOrdersDashboard
        orders={visibleOrders as PulseOrder[]}
        onReorder={handleReorder}
        onNavigateToShop={ctx.goShop}
        initialOrderNumber={orderNumber ?? null}
        onReturnItem={handleReturn}
        onCancelOrder={handleCancel}
      />
    );
  };

  return (
    <div
      className={
        isAether
          ? "min-h-screen bg-[#FAFAF8] text-[#0B0805]"
          : "min-h-screen bg-white text-gray-900"
      }
    >
      <StorefrontChrome part="top" />
      {renderContent()}
      <StorefrontChrome part="bottom" />

      <Dialog
        open={Boolean(returnTarget)}
        onOpenChange={(open) => {
          if (!open && !returning) setReturnTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Return item</DialogTitle>
            <DialogDescription>
              Tell the store why you are returning this item. The refund is
              started after the request is accepted.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            {RETURN_REASONS.map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => setReturnReason(reason)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                  returnReason === reason
                    ? "border-gray-900 bg-gray-50 font-medium"
                    : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                {reason}
              </button>
            ))}
            <textarea
              value={returnNotes}
              onChange={(event) => setReturnNotes(event.target.value)}
              placeholder="Add details (optional)"
              rows={3}
              className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-900"
            />
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setReturnTarget(null)}
              disabled={returning}
              className="rounded-full border border-gray-200 px-5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submitReturn()}
              disabled={returning}
              className="rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
            >
              {returning ? "Requesting..." : "Request return"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => {
          if (!open && !cancelling) setCancelTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel order</DialogTitle>
            <DialogDescription className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              This cancels the whole order and starts a refund. This cannot be
              undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              className="rounded-full border border-gray-200 px-5 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Keep order
            </button>
            <button
              type="button"
              onClick={() => void submitCancel()}
              disabled={cancelling}
              className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
            >
              {cancelling ? "Cancelling..." : "Cancel order"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
