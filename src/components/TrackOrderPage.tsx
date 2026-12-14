import React, { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import type { AdminDecision, FulfillmentType, OrderItem, OrderStatus, PaymentStatus, StatusHistoryEntry } from '../types';
import { formatNaira } from '../types';
import { OrderStatusTimeline } from './OrderStatusTimeline';
import { SafeImage } from './SafeImage';

interface TrackedOrderSummary {
  orderNumber: string;
  createdAt: string;
  updatedAt: string;
  customerFirstName: string;
  fulfillmentType: FulfillmentType;
  deliveryLocation: string;
  preferredDate: string;
  preferredTime: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  adminDecision: AdminDecision;
  paymentStatus: PaymentStatus;
  statusHistory: StatusHistoryEntry[];
}

interface TrackOrderPageProps {
  recentOrderNumbers: string[];
  initialOrderNumber?: string | null;
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({
  recentOrderNumbers,
  initialOrderNumber,
}) => {
  const [query, setQuery] = useState(initialOrderNumber || recentOrderNumbers[0] || 'SHC-2026-8412');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tracking, setTracking] = useState<TrackedOrderSummary | null>(null);

  const fetchOrder = async (orderNumber: string) => {
    const clean = orderNumber.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/orders/track/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok || !data.tracking) {
        setTracking(null);
        throw new Error(data.error || 'Order not found.');
      }
      setTracking(data.tracking);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch order status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrderNumber) {
      setQuery(initialOrderNumber);
      fetchOrder(initialOrderNumber);
    } else if (recentOrderNumbers.length > 0) {
      fetchOrder(recentOrderNumbers[0]);
    } else {
      fetchOrder('SHC-2026-8412');
    }
  }, [initialOrderNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrder(query);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
          SWEET AND HONEY CATERING · Live Kitchen Updates
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#171313]">
          Track Your Order
        </h1>
        <p className="text-sm sm:text-base text-[#171313]/75 max-w-2xl">
          Enter your unique order number (for example <span className="font-mono">SHC-2026-8412</span>)
          to check live kitchen progress from Order Received to Delivered.
        </p>
      </div>

      {/* Lookup Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-white rounded-xl border border-[#171313]/10 p-4 sm:p-5 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#171313]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter Order Number (e.g. SHC-2026-8412)"
            aria-label="Order Number"
            className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors whitespace-nowrap min-h-[44px]"
        >
          {loading ? 'Checking...' : 'Track Order'}
        </button>
      </form>

      {recentOrderNumbers.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#171313]/65 font-medium">Your recent orders:</span>
          {recentOrderNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setQuery(num);
                fetchOrder(num);
              }}
              className="px-3 py-1.5 font-mono font-semibold text-[#650D1B] bg-white border border-[#D4AF37]/50 rounded-md hover:bg-[#FFF8ED]"
            >
              {num}
            </button>
          ))}
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="p-5 rounded-xl bg-[#650D1B]/10 border border-[#650D1B]/30 text-sm text-[#650D1B] font-medium"
        >
          {errorMsg}
        </div>
      )}

      {tracking && (
        <div className="bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#171313]/10">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-[#171313]/65">
                <span>Order</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-bold text-[#650D1B]">{tracking.orderNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{tracking.paymentStatus}</span>
              </div>
              <h2 className="font-serif text-2xl font-bold text-[#171313]">
                {tracking.status}
              </h2>
              <p className="text-sm text-[#171313]/75">
                For {tracking.customerFirstName} · Scheduled {tracking.preferredDate} ({tracking.preferredTime})
              </p>
            </div>

            <button
              type="button"
              onClick={() => fetchOrder(tracking.orderNumber)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#650D1B] border border-[#650D1B]/25 rounded-md hover:bg-[#FFF8ED] self-start sm:self-auto min-h-[40px]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh Status</span>
            </button>
          </div>

          <OrderStatusTimeline
            currentStatus={tracking.status}
            history={tracking.statusHistory}
          />

          <div className="pt-4 border-t border-[#171313]/10 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-7 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#171313]/60">
                Ordered Dishes
              </h3>
              {tracking.items.map((item) => (
                <div
                  key={`${item.menuItemId}::${item.portionId}`}
                  className="flex items-center justify-between gap-3 text-sm"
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
                  <span className="font-mono font-semibold tabular-nums">
                    {formatNaira(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="md:col-span-5 bg-[#FFF8ED] rounded-xl p-5 border border-[#171313]/10 space-y-2 text-sm h-fit">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#650D1B]">
                Summary
              </p>
              <div className="flex justify-between text-[#171313]/75">
                <span>Fulfillment</span>
                <span className="capitalize font-medium">{tracking.fulfillmentType}</span>
              </div>
              <div className="flex justify-between text-[#171313]/75">
                <span>Location</span>
                <span className="text-right font-medium">{tracking.deliveryLocation}</span>
              </div>
              <div className="flex justify-between text-[#171313]/75">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatNaira(tracking.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#171313]/75">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">{formatNaira(tracking.deliveryFee)}</span>
              </div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-[#171313]/10">
                <span>Total</span>
                <span className="font-mono text-[#650D1B] tabular-nums">
                  {formatNaira(tracking.total)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
