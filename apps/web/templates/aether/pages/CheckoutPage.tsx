import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CreditCard, Truck, ShieldCheck, ShoppingBag, ArrowLeft, Check, Printer } from 'lucide-react';
import { CartItem, Order, ShippingAddress } from '../types';
import { formatINR } from '@/lib/format';

interface CheckoutPageProps {
  cartItems: CartItem[];
  onOrderPlaced: (order: Order) => void;
  onBack: () => void;
}

export default function CheckoutPage({
  cartItems,
  onOrderPlaced,
  onBack,
}: CheckoutPageProps) {
  const [step, setStep] = useState<1 | 2>(1); // 1: Info/Shipping, 2: Payment
  const [shipping, setShipping] = useState<ShippingAddress>({
    fullName: '',
    email: '',
    addressLine: '',
    city: '',
    postalCode: '',
    country: 'United States',
  });
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvc: '' });
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0); // discount amount
  const [isPlacing, setIsPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const subtotal = cartItems.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const shippingFee = subtotal >= 499 ? 0 : 49;
  const taxes = Math.round(subtotal * 0.08); // 8% tax
  const total = subtotal + shippingFee + taxes - appliedDiscount;

  const handleApplyDiscount = () => {
    if (discountCode.toUpperCase() === 'AETHER20' || discountCode.toUpperCase() === 'ÆTHER20') {
      setAppliedDiscount(Math.round(subtotal * 0.2)); // 20% off
    } else if (discountCode.toUpperCase() === 'MARKETLY') {
      setAppliedDiscount(Math.round(subtotal * 0.15)); // 15% off
    }
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shipping.fullName || !shipping.email || !shipping.addressLine || !shipping.city || !shipping.postalCode) return;
    setStep(2);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!card.number || !card.name || !card.expiry || !card.cvc) return;

    setIsPlacing(true);

    // Create a realistic order ID and details
    const orderId = 'MKT-' + Math.floor(100000 + Math.random() * 900000);
    const trackingNumber = 'ÆTH-' + Math.floor(20000000 + Math.random() * 80000000) + '-DK';
    
    setTimeout(() => {
      const newOrder: Order = {
        id: orderId,
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Kolkata' }),
        total: total,
        items: [...cartItems],
        status: 'Processing',
        trackingNumber: trackingNumber,
        shippingAddress: { ...shipping },
        timeline: [
          { status: 'Order Placed', date: 'Just now', description: 'Your order was successfully verified and registered.', completed: true },
          { status: 'Quality Assured', date: 'Pending', description: 'Our artisan conducts visual inspections prior to boxing.', completed: false },
          { status: 'Dispatched', date: 'Pending', description: 'Handed over to carbon-neutral shipping cargo courier.', completed: false },
          { status: 'Delivered', date: 'Pending', description: 'Arrived safely at your provided coordinates.', completed: false },
        ]
      };

      setIsPlacing(false);
      setPlacedOrder(newOrder);
      onOrderPlaced(newOrder);
    }, 1800);
  };

  if (placedOrder) {
    // SUCCESS VIEW view
    return (
      <div id="checkout-success-view" className="min-h-screen bg-[#FAFAF8] pt-28 lg:pt-36 pb-24 text-left select-none">
        <div className="max-w-2xl mx-auto px-6">
          <motion.div
            id="success-receipt-card"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white border border-[#ECE8E3] rounded-[22px] p-8 md:p-12 shadow-[0_8px_40px_rgba(0,0,0,0.02)] space-y-8"
          >
            {/* Checked checkmark icon circle */}
            <div className="flex flex-col items-center text-center space-y-4">
              <div
                className="p-4 rounded-full text-white flex items-center justify-center shadow-md animate-bounce bg-teal-700"
              >
                <Check className="w-8 h-8 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] tracking-[0.25em] font-medium uppercase text-[#60564C]">Receipt dispatched</span>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0B0805] font-sans">
                  Order Successfully Registered
                </h2>
              </div>
              <p className="text-xs text-[#60564C] leading-relaxed max-w-sm">
                Thank you for supporting slow craftsmanship. Your payment has cleared. An editorial PDF invoice has been dispatched to <strong className="text-[#0B0805]">{placedOrder.shippingAddress.email}</strong>.
              </p>
            </div>

            <hr className="border-[#ECE8E3]" />

            {/* Receipt Table */}
            <div id="receipt-table" className="space-y-4 text-xs font-sans text-[#60564C]">
              <div className="flex justify-between py-1">
                <span className="font-semibold uppercase tracking-wider text-[#0B0805]">Order Reference</span>
                <span className="font-mono font-bold text-[#0B0805]">{placedOrder.id}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="font-semibold uppercase tracking-wider text-[#0B0805]">Tracking Number</span>
                <span className="font-mono font-semibold text-[#0B0805]">{placedOrder.trackingNumber}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="font-semibold uppercase tracking-wider text-[#0B0805]">Address Coordinates</span>
                <span className="text-right text-[#0B0805]">
                  {placedOrder.shippingAddress.fullName}, {placedOrder.shippingAddress.addressLine}, {placedOrder.shippingAddress.city}, {placedOrder.shippingAddress.postalCode}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="font-semibold uppercase tracking-wider text-[#0B0805]">Invoice Amount Paid</span>
                <span className="font-mono font-bold text-base text-[#0B0805]">{formatINR(placedOrder.total)}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 pt-4">
              <button
                id="receipt-print-btn"
                onClick={() => window.print()}
                className="flex-1 py-3.5 border border-[#ECE8E3] rounded-[14px] text-[10px] tracking-wider uppercase font-semibold text-[#60564C] hover:border-[#0B0805]/40 hover:bg-[#FAFAF8] transition-all flex items-center justify-center space-x-2"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
              <button
                id="receipt-home-btn"
                onClick={onBack}
                className="flex-1 py-3.5 rounded-[14px] text-[10px] tracking-wider uppercase font-semibold text-white flex items-center justify-center space-x-2 shadow-sm hover:shadow-md cursor-pointer bg-teal-700"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Return to Store</span>
              </button>
            </div>

          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div id="checkout-billing-page" className="min-h-screen bg-[#FAFAF8] pt-28 lg:pt-36 pb-24 text-left select-none">
      <div id="checkout-inner" className="max-w-7xl mx-auto px-6 md:px-12">
        
        {/* Breadcrumb breadcrumb */}
        <button
          onClick={onBack}
          className="inline-flex items-center space-x-2 text-xs font-semibold uppercase tracking-widest text-[#60564C] hover:text-[#0B0805] mb-10 transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Exit Checkout</span>
        </button>

        {/* Step progress line bar */}
        <div id="checkout-steps-tracker" className="max-w-md mb-12 flex items-center justify-between text-[10px] tracking-widest uppercase font-semibold text-[#60564C]/50 relative">
          <div className="absolute top-2.5 left-0 right-0 h-[1.5px] bg-[#ECE8E3] z-0" />
          <div
            className="absolute top-2.5 left-0 h-[1.5px] bg-[#0B0805] transition-all duration-300 z-0"
            style={{ width: step === 1 ? '15%' : '85%' }}
          />

          <div className="flex flex-col items-center space-y-1 relative z-10 bg-[#FAFAF8] px-3">
            <span
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-[9px] font-bold ${
                step >= 1 ? 'border-[#0B0805] text-[#0B0805] bg-white' : 'border-[#ECE8E3]'
              }`}
            >
              1
            </span>
            <span className={step >= 1 ? 'text-[#0B0805]' : ''}>Shipping Address</span>
          </div>

          <div className="flex flex-col items-center space-y-1 relative z-10 bg-[#FAFAF8] px-3">
            <span
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-[9px] font-bold ${
                step === 2 ? 'border-[#0B0805] text-[#0B0805] bg-white' : 'border-[#ECE8E3]'
              }`}
            >
              2
            </span>
            <span className={step === 2 ? 'text-[#0B0805]' : ''}>Billing Details</span>
          </div>
        </div>

        {/* Two Column Layout Grid */}
        <div id="checkout-layout-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          
          {/* LEFT COLUMN: INFORMATION/SHIPPING AND PAYMENT FORMS */}
          <div id="checkout-forms-column" className="col-span-1 lg:col-span-7">
            
            <AnimatePresence mode="wait">
              {step === 1 ? (
                /* Step 1 Form */
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 15 }}
                  className="bg-white border border-[#ECE8E3] rounded-[18px] p-8 shadow-sm space-y-6"
                >
                  <h3 className="text-base font-bold text-[#0B0805] tracking-tight pb-3 border-b border-[#ECE8E3] font-sans">
                    1. Shipping Destination & Coordinates
                  </h3>

                  <form onSubmit={handleNextStep} className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Recipient Name</label>
                        <input
                          type="text"
                          required
                          value={shipping.fullName}
                          onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                          placeholder="e.g. Liam Vance"
                          className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                        />
                      </div>
                      <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Email (for PDF receipts)</label>
                        <input
                          type="email"
                          required
                          value={shipping.email}
                          onChange={(e) => setShipping({ ...shipping, email: e.target.value })}
                          placeholder="e.g. liam@example.com"
                          className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col space-y-1.5">
                      <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Physical Address Line</label>
                      <input
                        type="text"
                        required
                        value={shipping.addressLine}
                        onChange={(e) => setShipping({ ...shipping, addressLine: e.target.value })}
                        placeholder="Street details, apartment, suite or studio block"
                        className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">City / Municipality</label>
                        <input
                          type="text"
                          required
                          value={shipping.city}
                          onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                          placeholder="e.g. Portland"
                          className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                        />
                      </div>
                      <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Postal/Zip Code</label>
                        <input
                          type="text"
                          required
                          value={shipping.postalCode}
                          onChange={(e) => setShipping({ ...shipping, postalCode: e.target.value })}
                          placeholder="e.g. 97201"
                          className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col space-y-1.5">
                      <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Country Region</label>
                      <select
                        value={shipping.country}
                        onChange={(e) => setShipping({ ...shipping, country: e.target.value })}
                        className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                      >
                        <option value="United States">United States</option>
                        <option value="Denmark">Denmark</option>
                        <option value="Japan">Japan</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="Germany">Germany</option>
                      </select>
                    </div>

                    <div className="pt-4 flex justify-end">
                      <button
                        type="submit"
                        className="w-full py-4 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white transition-all duration-300 shadow-sm hover:shadow-md cursor-pointer text-center bg-teal-700"
                      >
                        Proceed to Payment
                      </button>
                    </div>
                  </form>
                </motion.div>
              ) : (
                /* Step 2 Form (Billing Card) */
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 15 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -15 }}
                  className="bg-white border border-[#ECE8E3] rounded-[18px] p-8 shadow-sm space-y-6"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-[#ECE8E3]">
                    <h3 className="text-base font-bold text-[#0B0805] tracking-tight font-sans">
                      2. Secure Billing Credentials
                    </h3>
                    <button
                      onClick={() => setStep(1)}
                      className="text-xs text-[#60564C] font-semibold uppercase tracking-wider hover:text-[#0B0805]"
                    >
                      Edit Address
                    </button>
                  </div>

                  <form onSubmit={handlePlaceOrder} className="space-y-5">
                    
                    {/* Simulated card design box */}
                    <div className="p-6 rounded-[14px] bg-[#0B0805] text-white space-y-6 shadow-md relative overflow-hidden font-mono select-none">
                      <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 blur-xl pointer-events-none" />
                      <div className="flex items-center justify-between">
                        <CreditCard className="w-8 h-8 text-white/85 stroke-[1]" />
                        <span className="text-[10px] tracking-widest uppercase font-bold text-white/50">ÆTHER COOPERATIVE</span>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[9px] text-white/40 tracking-wider uppercase block">Card Number</span>
                        <div className="text-lg tracking-widest font-mono text-white/90">
                          {card.number ? card.number.replace(/(\d{4})/g, '$1 ').trim() : '•••• •••• •••• ••••'}
                        </div>
                      </div>

                      <div className="flex justify-between items-end">
                        <div className="space-y-1">
                          <span className="text-[9px] text-white/40 tracking-wider uppercase block">Cardholder</span>
                          <div className="text-xs tracking-wider uppercase">{card.name || 'YOUR FULL NAME'}</div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] text-white/40 tracking-wider uppercase block">Expires</span>
                          <div className="text-xs tracking-wider">{card.expiry || 'MM/YY'}</div>
                        </div>
                      </div>
                    </div>

                    {/* Inputs panel */}
                    <div className="flex flex-col space-y-1.5">
                      <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Cardholder Name</label>
                      <input
                        type="text"
                        required
                        value={card.name}
                        onChange={(e) => setCard({ ...card, name: e.target.value })}
                        placeholder="e.g. Liam Vance"
                        className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                      />
                    </div>

                    <div className="flex flex-col space-y-1.5">
                      <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Card Number</label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        value={card.number}
                        onChange={(e) => setCard({ ...card, number: e.target.value.replace(/\D/g, '') })}
                        placeholder="16-digit card number (no spaces)"
                        className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Expiry Date</label>
                        <input
                          type="text"
                          required
                          maxLength={5}
                          value={card.expiry}
                          onChange={(e) => setCard({ ...card, expiry: e.target.value })}
                          placeholder="MM/YY"
                          className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                        />
                      </div>
                      <div className="flex flex-col space-y-1.5">
                        <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">CVV / Code</label>
                        <input
                          type="password"
                          required
                          maxLength={3}
                          value={card.cvc}
                          onChange={(e) => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '') })}
                          placeholder="3 digits"
                          className="w-full px-4 py-3 rounded-[12px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] transition-all focus:outline-none focus:border-[#0B0805]"
                        />
                      </div>
                    </div>

                    <div className="pt-4">
                      <button
                        type="submit"
                        disabled={isPlacing}
                        className="w-full py-4.5 rounded-[14px] text-xs font-semibold uppercase tracking-widest text-white transition-all duration-300 shadow-md hover:shadow-lg cursor-pointer text-center flex items-center justify-center space-x-2 disabled:opacity-50 bg-teal-700"
                      >
                        {isPlacing ? (
                          <>
                            <span className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
                            <span>Processing credentials...</span>
                          </>
                        ) : (
                          <span>Complete Secure Payment</span>
                        )}
                      </button>
                    </div>

                  </form>
                </motion.div>
              )}
            </AnimatePresence>

          </div>

          {/* RIGHT COLUMN: ORDER SUMMARY SIDEBAR */}
          <aside id="checkout-summary-sidebar" className="col-span-1 lg:col-span-5 bg-white border border-[#ECE8E3] rounded-[18px] p-6 space-y-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#0B0805] pb-3 border-b border-[#ECE8E3]">
              Review Order Summary
            </h3>

            {/* List of items being checked out */}
            <div id="summary-items" className="space-y-4 max-h-[220px] overflow-y-auto pb-4 border-b border-[#ECE8E3]/60">
              {cartItems.map((item) => {
                const vk = Object.values(item.selectedVariants).join(' / ');
                return (
                  <div key={item.id} id={`checkout-summary-item-${item.id}`} className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 text-left">
                      <img src={item.product.image} alt={item.product.name} className="w-8 h-10 object-cover rounded-[6px]" referrerPolicy="no-referrer" />
                      <div>
                        <h4 className="text-xs font-semibold text-[#0B0805] line-clamp-1">{item.product.name}</h4>
                        <span className="text-[9px] text-[#60564C] uppercase tracking-wider">Qty {item.quantity} {vk && `• ${vk}`}</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#0B0805] font-mono">{formatINR(item.product.price * item.quantity)}</span>
                  </div>
                );
              })}
            </div>

            {/* Promo Code Input Panel */}
            <div id="promo-container" className="space-y-2 text-left">
              <label className="text-[10px] tracking-wider uppercase font-semibold text-[#0B0805]">Apply Discount Code</label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  id="promo-code-input"
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value)}
                  placeholder="e.g. AETHER20 (20% off)"
                  className="flex-1 px-3.5 py-3 rounded-[10px] bg-[#FAFAF8] border border-[#ECE8E3] placeholder-[#60564C]/30 text-xs text-[#0B0805] uppercase font-semibold tracking-wider"
                />
                <button
                  type="button"
                  id="apply-promo-btn"
                  onClick={handleApplyDiscount}
                  className="px-4 py-3 rounded-[10px] border border-[#0B0805] text-[10px] tracking-wider uppercase font-semibold text-[#0B0805] hover:bg-[#0B0805] hover:text-white transition-all cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {(discountCode.toUpperCase() === 'AETHER20' || discountCode.toUpperCase() === 'MARKETLY' || discountCode.toUpperCase() === 'ÆTHER20') && appliedDiscount > 0 && (
                <span className="text-[10px] text-emerald-800 font-semibold block pt-1 animate-pulse">✓ Code Applied successfully!</span>
              )}
            </div>

            {/* Calculations Breakdown */}
            <div id="breakdown-details" className="space-y-2 pt-2 border-t border-[#ECE8E3]/60 text-xs text-[#60564C] font-sans">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-mono font-bold text-[#0B0805]">{formatINR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Carbon Neutral Courier</span>
                <span className="font-mono font-bold text-[#0B0805]">{shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>Customs Taxation (8%)</span>
                <span className="font-mono font-bold text-[#0B0805]">{formatINR(taxes)}</span>
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-emerald-800 font-semibold">
                  <span>Merchant Savings</span>
                  <span className="font-mono font-bold">-${appliedDiscount}.00</span>
                </div>
              )}
              <div className="flex justify-between text-sm pt-3 border-t border-[#ECE8E3] font-bold text-[#0B0805]">
                <span>Total Due</span>
                <span className="font-mono font-extrabold text-[#0B0805]">{formatINR(total)}</span>
              </div>
            </div>

            {/* Security Trust Badges */}
            <div id="checkout-trust" className="pt-4 border-t border-[#ECE8E3]/60 space-y-3">
              <div className="flex items-center space-x-2.5 text-xs text-[#60564C] font-sans">
                <ShieldCheck className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                <span>SSL Encrypted billing interface.</span>
              </div>
              <div className="flex items-center space-x-2.5 text-xs text-[#60564C] font-sans">
                <Truck className="w-4 h-4 text-[#0B0805] flex-shrink-0" />
                <span>Complimentary delivery insurance included.</span>
              </div>
            </div>

          </aside>

        </div>

      </div>
    </div>
  );
}
