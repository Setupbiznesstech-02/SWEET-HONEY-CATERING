import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { CartItem, DeliveryZone, FulfillmentType, Order } from '../types';
import { formatNaira } from '../types';
import { OrderStatusTimeline } from './OrderStatusTimeline';
import { SafeImage } from './SafeImage';
import type { AppView } from './Navbar';

interface PaystackHandlerOptions {
  key: string;
  email: string;
  amount: number;
  currency: string;
  ref: string;
  callback: (response: { reference: string }) => void;
  onClose: () => void;
}

declare global {
  interface Window {
    PaystackPop?: {
      setup: (options: PaystackHandlerOptions) => { openIframe: () => void };
    };
  }
}

interface CheckoutPageProps {
  items: CartItem[];
  deliveryZones: DeliveryZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  onOrderCompleted: (order: Order) => void;
  onNavigate: (view: AppView) => void;
}

function loadPaystackScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.PaystackPop) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://js.paystack.co/v1/inline.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.PaystackPop)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://js.paystack.co/v1/inline.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.PaystackPop));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  items,
  deliveryZones,
  selectedZoneId,
  onSelectZone,
  onOrderCompleted,
  onNavigate,
}) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  const { user, profile, privateInfo, signingIn, signInWithGoogle, syncOrderToFirestore } = useAuth();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<FulfillmentType>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [preferredDate, setPreferredDate] = useState(todayStr);
  const [preferredTime, setPreferredTime] = useState('1:00 PM - 3:00 PM');
  const [instructions, setInstructions] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [paystackConfig, setPaystackConfig] = useState<{
    publicKey: string | null;
    liveEnabled: boolean;
  }>({ publicKey: null, liveEnabled: false });

  // Paystack Test Sandbox Modal state when live Paystack keys aren't configured
  const [testModalOrder, setTestModalOrder] = useState<{
    order: Order;
    reference: string;
  } | null>(null);
  const [verifyingTestPayment, setVerifyingTestPayment] = useState(false);

  // Completed Order Confirmation State
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [copiedOrderNumber, setCopiedOrderNumber] = useState(false);

  useEffect(() => {
    fetch('/api/paystack/config')
      .then((res) => res.json())
      .then((data) => setPaystackConfig(data))
      .catch(() => {});
  }, []);

  // Pre-fill customer details when signed in
  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || profile?.displayName || user.displayName || '');
      setEmail((prev) => prev || privateInfo?.email || user.email || '');
      if (privateInfo?.phone) {
        setPhone((prev) => prev || privateInfo.phone);
      }
      if (privateInfo?.defaultAddress) {
        setDeliveryAddress((prev) => prev || privateInfo.defaultAddress);
      }
      if (
        privateInfo?.preferredZoneId &&
        deliveryZones.some((z) => z.id === privateInfo.preferredZoneId)
      ) {
        onSelectZone(privateInfo.preferredZoneId);
      }
    }
  }, [user, profile, privateInfo, deliveryZones, onSelectZone]);

  const selectedZone = deliveryZones.find((z) => z.id === selectedZoneId) ?? deliveryZones[0];
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = fulfillmentType === 'delivery' && selectedZone ? selectedZone.fee : 0;
  const total = subtotal + deliveryFee;

  const verifyPaymentOnServer = async (orderId: string, reference: string) => {
    const verifyRes = await fetch('/api/paystack/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, reference }),
    });
    const verifyData = await verifyRes.json();
    if (!verifyRes.ok || !verifyData.order) {
      throw new Error(verifyData.error || 'Could not verify Paystack payment.');
    }
    if (user) {
      await syncOrderToFirestore(verifyData.order);
    }
    setCompletedOrder(verifyData.order);
    onOrderCompleted(verifyData.order);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg('Your cart is empty. Please add dishes before checking out.');
      return;
    }

    setSubmitting(true);
    try {
      // 1. Persist order to database first
      const createRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          phone,
          email,
          fulfillmentType,
          deliveryZoneId: fulfillmentType === 'delivery' ? selectedZone?.id : 'pickup',
          deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : 'Kitchen Pickup',
          preferredDate,
          preferredTime,
          instructions,
          items: items.map((item) => ({
            menuItemId: item.menuItemId,
            portionId: item.portionId,
            quantity: item.quantity,
          })),
        }),
      });

      const createData = await createRes.json();
      if (!createRes.ok || !createData.order) {
        throw new Error(createData.error || 'Failed to submit your order.');
      }

      const createdOrder: Order = createData.order;

      // 2. Initialize Paystack transaction
      const initRes = await fetch('/api/paystack/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: createdOrder.id }),
      });
      const initData = await initRes.json();
      if (!initRes.ok) {
        throw new Error(initData.error || 'Unable to initialize Paystack checkout.');
      }

      // 3. Live Paystack Inline Checkout if keys are configured, else Paystack Sandbox Modal
      if (initData.mode === 'live' && paystackConfig.publicKey) {
        const scriptLoaded = await loadPaystackScript();
        if (scriptLoaded && window.PaystackPop) {
          const handler = window.PaystackPop.setup({
            key: paystackConfig.publicKey,
            email: createdOrder.email,
            amount: initData.amountKobo,
            currency: 'NGN',
            ref: initData.reference,
            callback: async (response) => {
              try {
                await verifyPaymentOnServer(createdOrder.id, response.reference);
              } catch (err) {
                setErrorMsg(err instanceof Error ? err.message : 'Payment verification failed.');
              } finally {
                setSubmitting(false);
              }
            },
            onClose: () => {
              setSubmitting(false);
              setErrorMsg(
                `Order ${createdOrder.orderNumber} was saved, but Paystack payment was cancelled before completion.`,
              );
            },
          });
          handler.openIframe();
          return;
        }
      }

      // Sandbox / Test Checkout Modal when live Paystack public/secret keys are not configured
      setTestModalOrder({ order: createdOrder, reference: initData.reference });
      setSubmitting(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setSubmitting(false);
    }
  };

  const handleConfirmTestPaystack = async () => {
    if (!testModalOrder) return;
    setVerifyingTestPayment(true);
    setErrorMsg(null);
    try {
      await verifyPaymentOnServer(testModalOrder.order.id, testModalOrder.reference);
      setTestModalOrder(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifyingTestPayment(false);
    }
  };

  const copyOrderNumber = () => {
    if (!completedOrder) return;
    navigator.clipboard?.writeText(completedOrder.orderNumber);
    setCopiedOrderNumber(true);
    window.setTimeout(() => setCopiedOrderNumber(false), 1800);
  };

  // --- Order Confirmation Screen ---
  if (completedOrder) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="bg-white rounded-2xl border border-[#D4AF37]/60 p-8 sm:p-10 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#650D1B] text-[#D4AF37] flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
            Sweet Taste, Golden Moments.
          </p>
          <h1 className="font-serif text-2xl sm:text-4xl font-bold text-[#171313]">
            THANK YOU FOR ORDERING FROM SWEET AND HONEY CATERING!
          </h1>
          <p className="text-sm sm:text-base text-[#171313]/75 max-w-xl mx-auto">
            Your Paystack payment has been verified and our Victoria Island culinary team has
            received your order.
          </p>

          <div className="inline-flex flex-wrap items-center justify-center gap-3 mt-2 px-5 py-3 rounded-xl bg-[#FFF8ED] border border-[#D4AF37]/50">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#171313]/70">
              Unique Order Number:
            </span>
            <span className="font-mono text-lg font-bold text-[#650D1B] tabular-nums">
              {completedOrder.orderNumber}
            </span>
            <button
              type="button"
              onClick={copyOrderNumber}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-[#650D1B] border border-[#650D1B]/25 rounded-md hover:bg-white transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedOrderNumber ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Live 6-stage Order Tracker */}
        <div className="bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#171313]">Order Status Tracker</h2>
              <p className="text-xs text-[#171313]/65">
                Current Status: <span className="font-semibold text-[#650D1B]">{completedOrder.status}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="text-sm font-semibold text-[#650D1B] hover:underline self-start sm:self-auto"
            >
              Open Full Order Tracker
            </button>
          </div>

          <OrderStatusTimeline
            currentStatus={completedOrder.status}
            history={completedOrder.statusHistory}
          />
        </div>

        {/* Order Receipt Details */}
        <div className="bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-[#171313]/10 text-sm">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#171313]/60">
                Customer &amp; Schedule
              </p>
              <p className="font-semibold text-[#171313]">{completedOrder.customerName}</p>
              <p className="text-[#171313]/75">{completedOrder.phone}</p>
              <p className="text-[#171313]/75">{completedOrder.email}</p>
              <p className="text-[#650D1B] font-medium pt-1">
                {completedOrder.preferredDate} · {completedOrder.preferredTime}
              </p>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#171313]/60">
                Fulfillment &amp; Payment
              </p>
              <p className="font-semibold text-[#171313] capitalize">
                {completedOrder.fulfillmentType} — {completedOrder.deliveryLocation}
              </p>
              <p className="text-[#171313]/75">{completedOrder.deliveryAddress}</p>
              <p className="text-xs font-mono text-[#171313]/70 pt-1">
                Paystack Ref: {completedOrder.paymentReference} ({completedOrder.paymentStatus})
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {completedOrder.items.map((item) => (
              <div
                key={`${item.menuItemId}::${item.portionId}`}
                className="flex items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-md overflow-hidden bg-[#F5EAD8] shrink-0">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-[#171313]">{item.name}</p>
                    <p className="text-xs text-[#171313]/65">
                      {item.portionLabel} × {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-mono font-semibold text-[#171313] tabular-nums">
                  {formatNaira(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#171313]/10 space-y-2 text-sm">
            <div className="flex justify-between text-[#171313]/75">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatNaira(completedOrder.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#171313]/75">
              <span>Delivery Fee</span>
              <span className="font-mono tabular-nums">{formatNaira(completedOrder.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#171313] pt-2 border-t border-[#171313]/10">
              <span>Total Paid</span>
              <span className="font-mono text-lg text-[#650D1B] tabular-nums">
                {formatNaira(completedOrder.total)}
              </span>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('order')}
              className="px-5 py-3 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md"
            >
              Order More Dishes
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-5 py-3 text-sm font-semibold text-[#171313] border border-[#171313]/20 hover:bg-[#F5EAD8] rounded-md"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Empty Cart Redirect Guard ---
  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-[#171313]">
          SWEET AND HONEY CATERING Checkout
        </h1>
        <p className="text-sm sm:text-base text-[#171313]/75">
          Your cart is currently empty. Add your favorite Nigerian dishes before checking out.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('order')}
          className="px-6 py-3 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md"
        >
          Browse Menu &amp; Order Now
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate('order')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#650D1B] hover:underline mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Menu</span>
      </button>

      <div className="mb-8 space-y-1">
        <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
          SWEET AND HONEY CATERING · Secure Checkout
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#171313]">
          Delivery Details &amp; Paystack Payment
        </h1>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-[#650D1B]/10 border border-[#650D1B]/30 text-sm text-[#650D1B] font-medium"
        >
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Customer & Delivery Form */}
        <form
          onSubmit={handleCheckoutSubmit}
          className="lg:col-span-7 bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-8 space-y-6"
        >
          {!user ? (
            <div className="p-4 rounded-xl bg-[#FFF8ED] border border-[#D4AF37]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-[#650D1B] mt-0.5 shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold text-[#171313]">
                    Save your delivery details &amp; order history
                  </p>
                  <p className="text-[#171313]/70">
                    Sign up with Google or continue with your account to pre-fill details.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={signInWithGoogle}
                  className="px-3.5 py-2 text-xs font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md whitespace-nowrap min-h-[38px]"
                >
                  {signingIn ? 'Connecting...' : 'Sign up with Google'}
                </button>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={signInWithGoogle}
                  className="px-3.5 py-2 text-xs font-semibold text-[#650D1B] bg-white hover:bg-[#F5EAD8] border border-[#650D1B]/30 rounded-md whitespace-nowrap min-h-[38px]"
                >
                  Continue with Google
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[#FFF8ED] border border-[#D4AF37]/50 flex items-center justify-between gap-3 text-xs">
              <span className="font-medium text-[#171313]">
                Signed in as <strong className="text-[#650D1B]">{user.email}</strong> — order will
                be saved to your account.
              </span>
            </div>
          )}

          <div className="space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#171313]">
              1. Customer Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="chk-name" className="block text-xs font-semibold text-[#171313]/80">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Toluwani Adeola"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#171313]/80">
                  Phone Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 800 000 0000"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-email" className="block text-xs font-semibold text-[#171313]/80">
                  Email Address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#171313]/10 space-y-4">
            <h2 className="font-serif text-xl font-bold text-[#171313]">
              2. Delivery or Pickup Preference
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`px-4 py-3 text-sm font-semibold rounded-lg border transition-colors min-h-[46px] ${
                  fulfillmentType === 'delivery'
                    ? 'bg-[#650D1B] text-[#FFF8ED] border-[#650D1B]'
                    : 'bg-[#FFF8ED]/60 text-[#171313] border-[#171313]/15 hover:border-[#650D1B]'
                }`}
              >
                Doorstep Delivery
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`px-4 py-3 text-sm font-semibold rounded-lg border transition-colors min-h-[46px] ${
                  fulfillmentType === 'pickup'
                    ? 'bg-[#650D1B] text-[#FFF8ED] border-[#650D1B]'
                    : 'bg-[#FFF8ED]/60 text-[#171313] border-[#171313]/15 hover:border-[#650D1B]'
                }`}
              >
                Kitchen Pickup (₦0)
              </button>
            </div>

            {fulfillmentType === 'delivery' ? (
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="chk-zone" className="block text-xs font-semibold text-[#171313]/80">
                    Delivery Location *
                  </label>
                  <select
                    id="chk-zone"
                    value={selectedZone?.id ?? ''}
                    onChange={(e) => onSelectZone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                  >
                    {deliveryZones.map((zone) => (
                      <option key={zone.id} value={zone.id}>
                        {zone.location} — {formatNaira(zone.fee)} ({zone.estimatedWindow})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="chk-address" className="block text-xs font-semibold text-[#171313]/80">
                    Street Delivery Address *
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House number, street name, estate or landmark"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                  />
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-[#FFF8ED] border border-[#D4AF37]/40 text-sm text-[#171313]/85">
                Pickup orders are collected hot from{' '}
                <span className="font-semibold text-[#650D1B]">
                  SWEET AND HONEY CATERING Flagship Kitchen, Victoria Island, Lagos
                </span>
                . No delivery fee applies.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="chk-date" className="block text-xs font-semibold text-[#171313]/80">
                  Preferred Date *
                </label>
                <input
                  id="chk-date"
                  type="date"
                  required
                  min={todayStr}
                  value={preferredDate}
                  onChange={(e) => setPreferredDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="chk-time" className="block text-xs font-semibold text-[#171313]/80">
                  Preferred Time Window *
                </label>
                <select
                  id="chk-time"
                  value={preferredTime}
                  onChange={(e) => setPreferredTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                >
                  <option value="11:00 AM - 1:00 PM">11:00 AM - 1:00 PM</option>
                  <option value="1:00 PM - 3:00 PM">1:00 PM - 3:00 PM</option>
                  <option value="3:00 PM - 5:00 PM">3:00 PM - 5:00 PM</option>
                  <option value="5:00 PM - 7:00 PM">5:00 PM - 7:00 PM</option>
                  <option value="7:00 PM - 8:30 PM">7:00 PM - 8:30 PM</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="chk-notes" className="block text-xs font-semibold text-[#171313]/80">
                Additional Instructions (Optional)
              </label>
              <textarea
                id="chk-notes"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Spice preference, allergies, gate pass code, or event presentation notes..."
                className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#171313]/10 space-y-3">
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm sm:text-base font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] border border-[#D4AF37]/50 rounded-md transition-colors disabled:opacity-60 min-h-[52px]"
            >
              <Lock className="w-4 h-4 text-[#D4AF37]" />
              <span>
                {submitting
                  ? 'Connecting to Paystack...'
                  : `Pay ${formatNaira(total)} Securely with Paystack`}
              </span>
            </button>
            <p className="flex items-center justify-center gap-2 text-xs text-[#171313]/65">
              <ShieldCheck className="w-4 h-4 text-[#650D1B]" />
              <span>
                Encrypted NGN (₦) checkout via Paystack
                {!paystackConfig.liveEnabled ? ' · Sandbox Mode Ready' : ''}
              </span>
            </p>
          </div>
        </form>

        {/* Right: Sticky Pre-Payment Order Summary */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[#171313]/10 pb-4">
            <h2 className="font-serif text-xl font-bold text-[#171313]">Order Summary</h2>
            <span className="text-xs font-mono text-[#171313]/65 tabular-nums">
              {items.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>

          <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.menuItemId}::${item.portionId}`}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#F5EAD8] shrink-0">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-serif text-sm font-bold text-[#171313] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#171313]/65 truncate">
                      {item.portionLabel} · Qty {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[#171313] tabular-nums shrink-0">
                  {formatNaira(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-[#171313]/10 space-y-2.5 text-sm">
            <div className="flex justify-between text-[#171313]/75">
              <span>Food Subtotal</span>
              <span className="font-mono tabular-nums">{formatNaira(subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#171313]/75">
              <span>
                {fulfillmentType === 'delivery'
                  ? `Delivery (${selectedZone?.location ?? 'Selected Zone'})`
                  : 'Kitchen Pickup'}
              </span>
              <span className="font-mono tabular-nums">{formatNaira(deliveryFee)}</span>
            </div>
            <div className="pt-3 border-t border-[#171313]/10 flex items-center justify-between">
              <span className="font-bold text-base text-[#171313]">Total to Pay</span>
              <span className="font-mono text-2xl font-bold text-[#650D1B] tabular-nums">
                {formatNaira(total)}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Paystack Test Checkout Modal (used when live keys are not yet set in environment) */}
      {testModalOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171313]/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Paystack Checkout"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#D4AF37]/50 shadow-2xl overflow-hidden">
            <div className="bg-[#171313] text-[#FFF8ED] px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-[#D4AF37]" />
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#D4AF37]">
                    Paystack Checkout · Sandbox
                  </p>
                  <p className="text-sm font-semibold">SWEET AND HONEY CATERING</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTestModalOrder(null)}
                aria-label="Cancel payment"
                className="p-1.5 text-[#FFF8ED]/70 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="p-4 rounded-xl bg-[#FFF8ED] border border-[#171313]/10 flex items-center justify-between">
                <div className="text-xs space-y-0.5">
                  <p className="text-[#171313]/65">{testModalOrder.order.email}</p>
                  <p className="font-mono text-[#171313]/80">{testModalOrder.reference}</p>
                </div>
                <span className="font-mono text-xl font-bold text-[#650D1B] tabular-nums">
                  {formatNaira(testModalOrder.order.total)}
                </span>
              </div>

              <div className="space-y-2 text-xs text-[#171313]/75">
                <p className="font-semibold text-[#171313]">
                  Test Payment Method Selected: Card (Success)
                </p>
                <p>
                  Authorize this test Paystack transaction to complete order{' '}
                  <span className="font-mono font-semibold text-[#650D1B]">
                    {testModalOrder.order.orderNumber}
                  </span>{' '}
                  and verify it on the server.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setTestModalOrder(null)}
                  className="flex-1 px-4 py-3 text-sm font-medium text-[#171313] border border-[#171313]/15 rounded-md hover:bg-[#F5EAD8]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={verifyingTestPayment}
                  onClick={handleConfirmTestPaystack}
                  className="flex-1 px-4 py-3 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md disabled:opacity-60"
                >
                  {verifyingTestPayment
                    ? 'Verifying...'
                    : `Pay ${formatNaira(testModalOrder.order.total)}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
