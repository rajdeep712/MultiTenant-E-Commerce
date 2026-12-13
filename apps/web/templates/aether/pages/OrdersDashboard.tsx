import { useState } from 'react';
import { Compass, ChevronRight, Package, RefreshCw, RotateCcw, XCircle } from 'lucide-react';
import { formatINR } from '@/lib/format';
import { CartItem, Order } from '../types';

interface OrdersDashboardProps {
  orders: Order[];
  onReorder: (order: Order) => void;
  onNavigateToShop: () => void;
  initialOrderNumber?: string | null;
  onReturnItem?: (order: Order, item: CartItem) => void;
  onCancelOrder?: (order: Order) => void;
}

const statusStyle = (status: string) => {
  switch (status) {
    case 'Delivered':
      return { backgroundColor: '#D1FAE5', color: '#065F46' };
    case 'Shipped':
      return { backgroundColor: '#E0E7FF', color: '#3730A3' };
    case 'Cancelled':
      return { backgroundColor: '#FEE2E2', color: '#991B1B' };
    case 'Returned':
      return { backgroundColor: '#EDE9FE', color: '#5B21B6' };
    default:
      return { backgroundColor: '#FEF3C7', color: '#92400E' };
  }
};

export default function OrdersDashboard({
  orders,
  onReorder,
  onNavigateToShop,
  initialOrderNumber,
  onReturnItem,
  onCancelOrder,
}: OrdersDashboardProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    orders.find((order) => order.id === initialOrderNumber)?.id ??
      (orders.length > 0 ? orders[0].id : null)
  );

  const activeOrder = orders.find((o) => o.id === selectedOrderId);

  return (
    <div id="orders-dashboard-page" className="min-h-screen bg-[#FAFAF8] pt-28 lg:pt-36 pb-24 text-left select-none">
      <div id="dashboard-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Title / Banner */}
        <div id="dashboard-header" className="border-b border-[#ECE8E3] pb-10 mb-12">
          <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C] block mb-2">
            Customer Portal
          </span>
          <h1
            id="dashboard-title"
            className="text-3xl md:text-5xl font-bold tracking-tight text-[#0B0805] font-['Space_Grotesk']"
          >
            Your Portfolio
          </h1>
          <p className="text-xs text-[#60564C] mt-2 font-sans">
            Track active cargo dispatches, download premium invoice receipts, and review historic purchases.
          </p>
        </div>

        {orders.length === 0 ? (
          /* Empty Dashboard state */
          <div id="dashboard-empty-state" className="py-24 px-8 rounded-[22px] border border-dashed border-[#ECE8E3] bg-white text-center flex flex-col items-center justify-center max-w-lg mx-auto">
            <Package className="w-12 h-12 stroke-[1.2] text-[#60564C]/40 mb-4" />
            <h3 className="text-base font-bold text-[#0B0805] tracking-tight mb-2">No Order Coordinates Registered</h3>
            <p className="text-xs text-[#60564C] max-w-xs mx-auto leading-relaxed mb-6 font-sans">
              You haven't completed any purchases on the Aether storefront yet. Place an order through checkout to see instant timelines.
            </p>
            <button
              id="dashboard-empty-shop-btn"
              onClick={onNavigateToShop}
              className="px-6 py-3 rounded-[12px] text-[10px] tracking-wider uppercase font-semibold text-white cursor-pointer bg-teal-700"
            >
              Explore Catalogue
            </button>
          </div>
        ) : (
          /* Live Dashboard Layout */
          <div id="dashboard-layout" className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            
            {/* LEFT: HISTORIC ORDERS LIST CARDS (4 Columns) */}
            <div id="dashboard-orders-list" className="col-span-1 lg:col-span-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-[#0B0805] pb-2 border-b border-[#ECE8E3]">
                Order Register
              </h3>

              <div id="orders-cards-scrollable" className="space-y-3 max-h-[550px] overflow-y-auto pr-2">
                {orders.map((ord) => {
                  const isSelected = selectedOrderId === ord.id;
                  const totalItemsCount = ord.items.reduce((acc, i) => acc + i.quantity, 0);

                  return (
                    <div
                      key={ord.id}
                      id={`order-sidebar-card-${ord.id}`}
                      onClick={() => setSelectedOrderId(ord.id)}
                      className={`p-5 rounded-[16px] border text-left cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-white border-[#0B0805] shadow-[0_4px_20px_rgba(0,0,0,0.02)]'
                          : 'bg-[#FAFAF8]/50 border-[#ECE8E3] hover:bg-white hover:border-[#ECE8E3]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-3 text-[10px] tracking-wider uppercase font-semibold text-[#60564C]">
                        <span>{ord.date}</span>
                        <span
                          className="px-2 py-1 rounded-full text-[9px] font-bold"
                          style={statusStyle(ord.status)}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <h4 className="text-sm font-bold text-[#0B0805] font-mono mb-1">
                        {ord.id}
                      </h4>

                      <p className="text-xs text-[#60564C] mb-4 font-sans">
                        {totalItemsCount} pieces purchased • <strong className="text-[#0B0805] font-mono">{formatINR(ord.total)}</strong>
                      </p>

                      <div className="flex items-center text-xs font-semibold uppercase tracking-wider text-[#0B0805] hover:opacity-80 transition-opacity">
                        <span>Details Panel</span>
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RIGHT: SELECTED ACTIVE ORDER DETAILS/TIMELINES (7 Columns) */}
            <div id="dashboard-order-details" className="col-span-1 lg:col-span-7 bg-white border border-[#ECE8E3] rounded-[18px] p-6 sm:p-8 space-y-8 shadow-sm">
              
              {activeOrder ? (
                <>
                  {/* Order Overview Header */}
                  <div id="active-order-header" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#ECE8E3]">
                    <div className="text-left space-y-1">
                      <span className="text-[9px] tracking-wider uppercase font-semibold text-[#60564C]">Active Details Coordinate</span>
                      <h3 className="text-lg font-bold text-[#0B0805] font-mono">
                        {activeOrder.id}
                      </h3>
                      <p className="text-xs text-[#60564C] font-sans">Registered on {activeOrder.date}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {activeOrder.canCancel && onCancelOrder && (
                        <button
                          onClick={() => onCancelOrder(activeOrder)}
                          className="px-5 py-3 rounded-[12px] text-[10px] tracking-wider uppercase font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Cancel Order</span>
                        </button>
                      )}
                      <button
                        id="active-order-reorder"
                        onClick={() => onReorder(activeOrder)}
                        className="px-5 py-3 rounded-[12px] text-[10px] tracking-wider uppercase font-semibold bg-[#0B0805] text-white hover:bg-zinc-800 transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Reorder Bundle</span>
                      </button>
                    </div>
                  </div>

                  {/* CARGO TRACKING PROCESS TIMELINE */}
                  <div id="active-order-timeline" className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-[#0B0805] flex items-center space-x-2">
                      <Compass className="w-4 h-4 stroke-[1.5]" />
                      <span>Dispatch Progression</span>
                    </h4>

                    {/* Vertical timeline items layout */}
                    <div className="relative pl-6 space-y-6 text-xs text-[#60564C] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-[#ECE8E3]">
                      {activeOrder.timeline.map((evt, idx) => {
                        const isDone = evt.completed || activeOrder.status === 'Delivered';
                        return (
                          <div key={idx} id={`timeline-event-${idx}`} className="relative text-left">
                            {/* Point Bullet */}
                            <div
                              className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 bg-white transition-all duration-300 ${
                                isDone ? 'border-teal-700 bg-teal-700' : 'border-[#ECE8E3]'
                              }`}
                            />
                            <div className="space-y-1">
                              <div className="flex items-center space-x-3">
                                <span className={`font-semibold uppercase tracking-wider ${isDone ? 'text-[#0B0805]' : 'text-[#60564C]/50'}`}>
                                  {evt.status}
                                </span>
                                <span className="text-[9px] font-mono text-[#60564C]/50">{evt.date}</span>
                              </div>
                              <p className="text-[11px] text-[#60564C]/75 leading-relaxed font-sans">{evt.description}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <hr className="border-[#ECE8E3]/60" />

                  {/* PRODUCTS BROUGHT */}
                  <div id="active-order-products" className="space-y-4">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-[#0B0805]">
                      Acquired Artifacts
                    </h4>

                    <div className="space-y-4 max-h-[220px] overflow-y-auto">
                      {activeOrder.items.map((item) => {
                        const variantText = item.variantLabel || Object.values(item.selectedVariants).join(' / ');
                        return (
                          <div
                            key={item.id}
                            id={`acquired-item-${item.id}`}
                            className="flex items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-center space-x-3">
                              <img
                                src={item.variantImage ?? item.product.image}
                                alt={item.product.name}
                                className="w-10 h-12 object-cover rounded-[8px] border border-[#ECE8E3]"
                                referrerPolicy="no-referrer"
                              />
                              <div className="text-left">
                                <h5 className="font-semibold text-[#0B0805] line-clamp-1">{item.product.name}</h5>
                                <span className="text-[10px] text-[#60564C] uppercase tracking-wider">
                                  Qty {item.quantity} {variantText && `• ${variantText}`}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {item.canReturn && onReturnItem && (
                                <button
                                  onClick={() => onReturnItem(activeOrder, item)}
                                  className="px-3 py-2 rounded-[8px] text-[9px] font-bold uppercase tracking-wider border border-[#ECE8E3] text-[#0B0805] hover:border-[#0B0805] transition-colors"
                                >
                                  <RotateCcw className="w-3 h-3 inline mr-1" />
                                  Return
                                </button>
                              )}
                              <span className="font-mono font-bold text-[#0B0805]">
                                {formatINR((item.unitPrice ?? item.product.price) * item.quantity)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <hr className="border-[#ECE8E3]/60" />

                  {/* SHIPPING SUMMARY AND INVOICE */}
                  <div id="active-order-shipping-block" className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs text-[#60564C] font-sans">
                    <div className="space-y-2">
                      <h5 className="font-semibold uppercase tracking-wider text-[#0B0805]">Shipping Coordinates</h5>
                      <p className="leading-relaxed">
                        {activeOrder.shippingAddress.fullName}<br />
                        {activeOrder.shippingAddress.addressLine}<br />
                        {activeOrder.shippingAddress.city}, {activeOrder.shippingAddress.postalCode}<br />
                        {activeOrder.shippingAddress.country}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h5 className="font-semibold uppercase tracking-wider text-[#0B0805]">Financial Summary</h5>
                      <div className="space-y-1.5 border-b border-[#ECE8E3]/60 pb-2">
                        <div className="flex justify-between">
                          <span>Dispatch Cost</span>
                          <span className="font-mono text-[#0B0805]">FREE</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Taxes Applied</span>
                          <span className="font-mono text-[#0B0805]">Included</span>
                        </div>
                      </div>
                      <div className="flex justify-between font-bold text-sm text-[#0B0805]">
                        <span>Total Paid</span>
                        <span className="font-mono text-base">{formatINR(activeOrder.total)}</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-xs text-[#60564C]">
                  Select an order on the left registry to view live tracking milestones.
                </div>
              )}

            </div>

          </div>
        )}

      </div>
    </div>
  );
}
