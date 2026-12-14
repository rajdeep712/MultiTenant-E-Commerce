'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Lock, CreditCard, MapPin, Truck } from 'lucide-react';
import { CartItem } from '../types';
import { formatINR } from '@/lib/format';

type CheckoutStep = 'information' | 'shipping' | 'payment' | 'confirmation';

interface CheckoutPageProps {
  cartItems: CartItem[];
  onOrderPlaced: (order: any) => void;
  onBack: () => void;
}

export default function CheckoutPage({ cartItems, onOrderPlaced, onBack }: CheckoutPageProps) {
  const [step, setStep] = useState<CheckoutStep>('information');

  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    state: '',
    zip: '',
    cardNumber: '',
    expiry: '',
    cvc: '',
  });

  const cartTotal = cartItems.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const shippingCost = cartTotal > 499 ? 0 : 49;
  const tax = cartTotal * 0.08;
  const finalTotal = cartTotal + shippingCost + tax;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'information') setStep('shipping');
    else if (step === 'shipping') setStep('payment');
    else if (step === 'payment') {
      setStep('confirmation');
      onOrderPlaced({
        id: 'ORD-' + Math.floor(Math.random() * 900000 + 100000),
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' }),
        status: 'Processing',
        items: cartItems,
        total: finalTotal,
      });
    }
  };

  const StepIndicator = () => (
    <div className="flex items-center justify-between sm:justify-start sm:gap-4 mb-8">
      <div className={`flex items-center gap-2 text-sm font-medium ${step === 'information' ? 'text-blue-600' : 'text-gray-900'}`}>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs text-white ${step === 'information' ? 'bg-blue-600' : 'bg-gray-900'}`}>1</div>
        <span className="hidden sm:inline">Information</span>
      </div>
      <div className={`h-px w-8 sm:w-12 ${step === 'information' ? 'bg-gray-200' : 'bg-gray-900'}`} />

      <div className={`flex items-center gap-2 text-sm font-medium ${step === 'shipping' ? 'text-blue-600' : step === 'payment' || step === 'confirmation' ? 'text-gray-900' : 'text-gray-500'}`}>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs text-white ${step === 'shipping' ? 'bg-blue-600' : step === 'payment' || step === 'confirmation' ? 'bg-gray-900' : 'bg-gray-400'}`}>2</div>
        <span className="hidden sm:inline">Shipping</span>
      </div>
      <div className={`h-px w-8 sm:w-12 ${step === 'information' || step === 'shipping' ? 'bg-gray-200' : 'bg-gray-900'}`} />

      <div className={`flex items-center gap-2 text-sm font-medium ${step === 'payment' ? 'text-blue-600' : step === 'confirmation' ? 'text-gray-900' : 'text-gray-500'}`}>
        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs text-white ${step === 'payment' ? 'bg-blue-600' : step === 'confirmation' ? 'bg-gray-900' : 'bg-gray-400'}`}>3</div>
        <span className="hidden sm:inline">Payment</span>
      </div>
    </div>
  );

  if (step === 'confirmation') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-white border border-gray-200 p-10 rounded-[40px] shadow-xl max-w-lg w-full text-center relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-600 to-purple-600" />
          <div className="w-24 h-24 bg-emerald-500/10 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="w-12 h-12" />
          </div>
          <h1 className="text-3xl font-bold mb-4 text-gray-900">Order Confirmed!</h1>
          <p className="text-gray-500 mb-2">Thank you for your purchase, {formData.firstName}.</p>
          <p className="text-gray-500 mb-8">We've sent a confirmation email to <strong className="text-gray-900">{formData.email}</strong> with your order details.</p>

          <div className="bg-gray-50 rounded-2xl p-4 mb-8 text-left">
            <p className="text-sm text-gray-500 mb-1">Order Number</p>
            <p className="font-mono font-medium text-lg text-gray-900">ORD-{Math.floor(Math.random() * 900000) + 100000}</p>
          </div>

          <button
            onClick={onBack}
            className="w-full h-14 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-medium text-lg"
          >
            Continue Shopping
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <button onClick={onBack} className="text-2xl font-bold tracking-tighter text-gray-900">
            PULSE<span className="text-blue-600">.</span>
          </button>
          <button onClick={onBack} className="text-sm font-medium hover:text-blue-600 transition-colors flex items-center gap-2 text-gray-500">
            Cancel <span className="hidden sm:inline">Checkout</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full flex flex-col-reverse lg:flex-row gap-12">
        <div className="flex-1 lg:max-w-2xl">
          <StepIndicator />

          <form onSubmit={handleNextStep}>
            <AnimatePresence mode="wait">
              {step === 'information' && (
                <motion.div
                  key="info"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                  <div>
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900">
                      <Lock className="w-5 h-5 text-gray-500" /> Contact Information
                    </h2>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="Email address"
                      className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900"
                    />
                  </div>

                  <div>
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900">
                      <MapPin className="w-5 h-5 text-gray-500" /> Shipping Address
                    </h2>
                    <div className="grid grid-cols-2 gap-4">
                      <input type="text" name="firstName" required value={formData.firstName} onChange={handleInputChange} placeholder="First name" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900" />
                      <input type="text" name="lastName" required value={formData.lastName} onChange={handleInputChange} placeholder="Last name" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900" />
                      <input type="text" name="address" required value={formData.address} onChange={handleInputChange} placeholder="Address" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900 col-span-2" />
                      <input type="text" name="city" required value={formData.city} onChange={handleInputChange} placeholder="City" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900 col-span-2 sm:col-span-1" />
                      <div className="grid grid-cols-2 gap-4 col-span-2 sm:col-span-1">
                        <input type="text" name="state" required value={formData.state} onChange={handleInputChange} placeholder="State" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900" />
                        <input type="text" name="zip" required value={formData.zip} onChange={handleInputChange} placeholder="ZIP code" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow text-gray-900" />
                      </div>
                    </div>
                  </div>

                  <button type="submit" className="w-full h-14 rounded-xl bg-gray-900 text-white text-lg font-medium hover:bg-gray-800 transition-colors">
                    Continue to Shipping
                  </button>
                </motion.div>
              )}

              {step === 'shipping' && (
                <motion.div
                  key="shipping"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-8"
                >
                  <div className="bg-white border border-gray-200 rounded-2xl p-4 text-sm mb-8">
                    <div className="flex justify-between py-2 border-b border-gray-200">
                      <span className="text-gray-500">Contact</span>
                      <span className="font-medium text-gray-900">{formData.email}</span>
                      <button type="button" onClick={() => setStep('information')} className="text-blue-600 hover:underline">Change</button>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-500">Ship to</span>
                      <span className="font-medium text-gray-900">{formData.address}, {formData.city}</span>
                      <button type="button" onClick={() => setStep('information')} className="text-blue-600 hover:underline">Change</button>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900">
                      <Truck className="w-5 h-5 text-gray-500" /> Shipping Method
                    </h2>
                    <div className="space-y-3">
                      <label className="flex items-center justify-between p-4 border border-blue-600 bg-blue-50 rounded-xl cursor-pointer">
                        <div className="flex items-center gap-3">
                          <input type="radio" name="shipping" defaultChecked className="accent-blue-600" />
                          <div>
                            <p className="font-medium text-gray-900">Standard Shipping</p>
                            <p className="text-sm text-gray-500">3-5 business days</p>
                          </div>
                        </div>
                        <span className="font-medium text-gray-900">{shippingCost === 0 ? 'Free' : formatINR(shippingCost)}</span>
                      </label>
                      <label className="flex items-center justify-between p-4 border border-gray-200 hover:border-blue-500/50 bg-white rounded-xl cursor-pointer transition-colors">
                        <div className="flex items-center gap-3">
                          <input type="radio" name="shipping" className="accent-blue-600" />
                          <div>
                            <p className="font-medium text-gray-900">Express Shipping</p>
                            <p className="text-sm text-gray-500">1-2 business days</p>
                          </div>
                        </div>
                        <span className="font-medium text-gray-900">{formatINR(149)}</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button type="button" onClick={() => setStep('information')} className="h-14 px-6 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50">
                      Back
                    </button>
                    <button type="submit" className="flex-1 h-14 rounded-xl bg-gray-900 text-white text-lg font-medium hover:bg-gray-800 transition-colors">
                      Continue to Payment
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 'payment' && (
                <motion.div
                  key="payment"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-8"
                >
                  <div className="bg-white border border-gray-200 rounded-2xl p-4 text-sm mb-8">
                    <div className="flex justify-between py-2 border-b border-gray-200">
                      <span className="text-gray-500">Contact</span>
                      <span className="font-medium text-gray-900">{formData.email}</span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-500">Ship to</span>
                      <span className="font-medium text-gray-900">{formData.address}, {formData.city}</span>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-gray-900">
                      <CreditCard className="w-5 h-5 text-gray-500" /> Payment Details
                    </h2>
                    <p className="text-sm text-gray-500 mb-4">All transactions are secure and encrypted.</p>

                    <div className="bg-white border border-gray-200 rounded-2xl p-6">
                      <div className="space-y-4">
                        <input type="text" name="cardNumber" required value={formData.cardNumber} onChange={handleInputChange} placeholder="Card number" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow font-mono text-gray-900" />
                        <div className="grid grid-cols-2 gap-4">
                          <input type="text" name="expiry" required value={formData.expiry} onChange={handleInputChange} placeholder="MM / YY" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow font-mono text-gray-900" />
                          <input type="text" name="cvc" required value={formData.cvc} onChange={handleInputChange} placeholder="CVC" className="w-full h-14 px-4 rounded-xl border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-shadow font-mono text-gray-900" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button type="button" onClick={() => setStep('shipping')} className="h-14 px-6 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50">
                      Back
                    </button>
                    <button type="submit" className="flex-1 h-14 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white text-lg font-medium shadow-md">
                      Pay {formatINR(finalTotal)}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </div>

        <div className="lg:w-[400px]">
          <div className="bg-gray-50/30 border border-gray-200 rounded-[32px] p-6 sticky top-8">
            <h3 className="font-bold text-lg mb-6 text-gray-900">Order Summary</h3>

            <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2 mb-6">
              {cartItems.map((item) => (
                <div key={item.id} className="flex gap-4 items-center">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-white border border-gray-200 relative shrink-0">
                    <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover" />
                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-gray-900 text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm line-clamp-1 text-gray-900">{item.product.name}</p>
                    <p className="text-xs text-gray-500">{item.color} {item.size ? `/ ${item.size}` : ''}</p>
                  </div>
                  <span className="font-medium text-gray-900">{formatINR(item.product.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="h-px w-full bg-gray-200 mb-6" />

            <div className="space-y-3 mb-6 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Subtotal</span>
                <span className="font-medium text-gray-900">{formatINR(cartTotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Shipping</span>
                <span className="font-medium text-gray-900">{shippingCost === 0 ? 'Free' : formatINR(shippingCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Estimated Tax</span>
                <span className="font-medium text-gray-900">{formatINR(tax)}</span>
              </div>
            </div>

            <div className="h-px w-full bg-gray-200 mb-6" />

            <div className="flex justify-between items-end">
              <span className="font-bold text-lg text-gray-900">Total</span>
              <span className="text-3xl font-bold text-blue-600">{formatINR(finalTotal)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
