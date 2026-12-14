import React from 'react';
import { Check, ChefHat, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';
import type { OrderStatus, StatusHistoryEntry } from '../types';
import { ORDER_TRACKING_STEPS } from '../types';

interface OrderStatusTimelineProps {
  currentStatus: OrderStatus;
  history: StatusHistoryEntry[];
}

const STEP_ICONS: Record<string, React.ReactNode> = {
  'Order Received': <Clock className="w-4 h-4" />,
  'Order Confirmed': <Check className="w-4 h-4" />,
  'Preparing Your Food': <ChefHat className="w-4 h-4" />,
  'Ready for Dispatch': <PackageCheck className="w-4 h-4" />,
  'Out for Delivery': <Truck className="w-4 h-4" />,
  Delivered: <Check className="w-4 h-4" />,
};

export const OrderStatusTimeline: React.FC<OrderStatusTimelineProps> = ({
  currentStatus,
  history,
}) => {
  if (currentStatus === 'Rejected') {
    const rejectionEntry = [...history].reverse().find((h) => h.status === 'Rejected');
    return (
      <div className="bg-[#650D1B]/5 border border-[#650D1B]/30 rounded-xl p-6 flex items-start gap-4">
        <XCircle className="w-6 h-6 text-[#650D1B] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="font-serif text-lg font-bold text-[#650D1B]">Order Declined</h3>
          <p className="text-sm text-[#171313]/80">
            {rejectionEntry?.note ||
              'Unfortunately, the kitchen could not fulfill this order at the requested time.'}
          </p>
        </div>
      </div>
    );
  }

  const currentIdx = ORDER_TRACKING_STEPS.indexOf(currentStatus);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ORDER_TRACKING_STEPS.map((step, index) => {
          const completed = index <= currentIdx;
          const isCurrent = index === currentIdx;
          const entry = history.find((h) => h.status === step);

          return (
            <div
              key={step}
              className={`rounded-xl border p-4 transition-colors ${
                isCurrent
                  ? 'bg-[#650D1B] text-[#FFF8ED] border-[#D4AF37]'
                  : completed
                  ? 'bg-[#FFF8ED] text-[#171313] border-[#D4AF37]/70'
                  : 'bg-white text-[#171313]/50 border-[#171313]/10'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isCurrent ? 'text-[#D4AF37]' : completed ? 'text-[#650D1B]' : 'text-[#171313]/40'
                  }`}
                >
                  0{index + 1}
                </span>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center ${
                    isCurrent
                      ? 'bg-[#D4AF37] text-[#171313]'
                      : completed
                      ? 'bg-[#650D1B] text-[#FFF8ED]'
                      : 'bg-[#171313]/8 text-[#171313]/40'
                  }`}
                >
                  {STEP_ICONS[step]}
                </span>
              </div>
              <p className="font-serif text-sm font-bold">{step}</p>
              <p
                className={`text-xs mt-1 ${
                  isCurrent
                    ? 'text-[#FFF8ED]/80'
                    : completed
                    ? 'text-[#171313]/70'
                    : 'text-[#171313]/45'
                }`}
              >
                {entry
                  ? new Date(entry.timestamp).toLocaleTimeString('en-NG', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Pending'}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
