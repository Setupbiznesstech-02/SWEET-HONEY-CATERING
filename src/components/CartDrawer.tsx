import React from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { CartItem, DeliveryZone } from '../types';
import { formatNaira } from '../types';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  deliveryZones: DeliveryZone[];
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  onUpdateQuantity: (menuItemId: string, portionId: string, delta: number) => void;
  onRemoveItem: (menuItemId: string, portionId: string) => void;
  onProceedToCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  deliveryZones,
  selectedZoneId,
  onSelectZone,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
}) => {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const selectedZone = deliveryZones.find((z) => z.id === selectedZoneId) ?? deliveryZones[0];
  const deliveryFee = items.length > 0 && selectedZone ? selectedZone.fee : 0;
  const total = subtotal + deliveryFee;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Cart">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#171313]/55 backdrop-blur-xs"
          />

          {/* Full-screen on mobile, slide-out drawer on desktop */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full sm:max-w-md h-full bg-[#FFF8ED] text-[#171313] flex flex-col border-l border-[#D4AF37]/30 shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-[#171313]/10 flex items-center justify-between bg-white">
              <div>
                <p className="text-[11px] font-semibold tracking-wider uppercase text-[#650D1B]">
                  SWEET AND HONEY CATERING
                </p>
                <h2 className="font-serif text-xl font-bold text-[#171313]">Your Order Bag</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping cart"
                className="w-10 h-10 inline-flex items-center justify-center rounded-md border border-[#171313]/15 text-[#171313] hover:bg-[#F5EAD8] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-[#F5EAD8] flex items-center justify-center text-[#650D1B]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#171313]">
                    Your order bag is empty
                  </h3>
                  <p className="text-sm text-[#171313]/70 max-w-xs">
                    Browse our signature Nigerian dishes, small chops platters, and grilled feasts to
                    begin your order.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.menuItemId}::${item.portionId}`}
                    className="bg-white rounded-xl border border-[#171313]/10 p-3.5 flex gap-3.5"
                  >
                    <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#F5EAD8] shrink-0">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-serif text-sm font-bold text-[#171313] truncate">
                            {item.name}
                          </h4>
                          <p className="text-xs text-[#171313]/65 truncate">{item.portionLabel}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.menuItemId, item.portionId)}
                          aria-label={`Remove ${item.name}`}
                          className="p-1.5 text-[#171313]/50 hover:text-[#650D1B] transition-colors shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2">
                        <div className="inline-flex items-center border border-[#171313]/15 rounded-md">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.menuItemId, item.portionId, -1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#F5EAD8] text-[#171313]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.menuItemId, item.portionId, 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center hover:bg-[#F5EAD8] text-[#171313]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="block font-mono text-sm font-semibold text-[#650D1B] tabular-nums">
                            {formatNaira(item.unitPrice * item.quantity)}
                          </span>
                          <span className="block font-mono text-[11px] text-[#171313]/55 tabular-nums">
                            {formatNaira(item.unitPrice)} each
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer Totals & Checkout */}
            {items.length > 0 && (
              <div className="px-5 sm:px-6 py-5 bg-white border-t border-[#171313]/10 space-y-4">
                {deliveryZones.length > 0 && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="cart-delivery-zone"
                      className="block text-xs font-semibold text-[#171313]/75"
                    >
                      Estimate Delivery Location
                    </label>
                    <select
                      id="cart-delivery-zone"
                      value={selectedZone?.id ?? ''}
                      onChange={(e) => onSelectZone(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-[#FFF8ED] border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B]"
                    >
                      {deliveryZones.map((zone) => (
                        <option key={zone.id} value={zone.id}>
                          {zone.location} ({formatNaira(zone.fee)})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-2 text-sm">
                  <div className="flex items-center justify-between text-[#171313]/75">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#171313]/75">
                    <span>Estimated Delivery</span>
                    <span className="font-mono tabular-nums">{formatNaira(deliveryFee)}</span>
                  </div>
                  <div className="pt-2 border-t border-[#171313]/10 flex items-center justify-between font-bold text-base text-[#171313]">
                    <span>Total Amount</span>
                    <span className="font-mono text-lg text-[#650D1B] tabular-nums">
                      {formatNaira(total)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onProceedToCheckout}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] border border-[#D4AF37]/40 rounded-md transition-colors min-h-[48px]"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
