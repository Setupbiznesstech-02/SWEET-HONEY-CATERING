import React from 'react';
import { BrandEmblem } from './BrandLogo';
import type { AppView } from './Navbar';

interface FooterProps {
  onNavigate: (view: AppView) => void;
  onOpenInquiry: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenInquiry }) => {
  return (
    <footer className="bg-[#171313] text-[#FFF8ED] border-t border-[#D4AF37]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#FFF8ED]/10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <BrandEmblem className="w-10 h-10 shrink-0" />
              <div>
                <p className="font-serif text-lg font-bold tracking-wide text-[#FFF8ED]">
                  SWEET AND HONEY CATERING
                </p>
                <p className="text-sm italic text-[#D4AF37]">Sweet Taste, Golden Moments.</p>
              </div>
            </div>
            <p className="text-sm text-[#FFF8ED]/75 leading-relaxed max-w-md">
              Bespoke Nigerian and continental cuisine crafted with firewood-smoked richness,
              pure wildflower honey glazes, and gracious hospitality for private celebrations and
              executive tables across Lagos.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#D4AF37] uppercase">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FFF8ED]/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('order')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Online Ordering Menu
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('track')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Track Your Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenInquiry}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Event Catering Inquiries
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('account')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Sign Up / My Account
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="hover:text-[#D4AF37] transition-colors"
                >
                  Administrator Portal
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider text-[#D4AF37] uppercase">
              Flagship Kitchen & Service Hours
            </h3>
            <div className="space-y-2 text-sm text-[#FFF8ED]/80">
              <p>Victoria Island Flagship Kitchen, Lagos</p>
              <p>Monday – Sunday · 9:00 AM – 8:30 PM</p>
              <p className="text-[#D4AF37]/90">Payments Secured by Paystack (NGN ₦)</p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="px-5 py-2.5 text-xs font-semibold tracking-wider text-[#171313] bg-[#D4AF37] hover:bg-[#E5C76B] rounded-md transition-colors"
              >
                ORDER NOW
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFF8ED]/60">
          <p>© {new Date().getFullYear()} SWEET AND HONEY CATERING. All rights reserved.</p>
          <p>Sweet Taste, Golden Moments.</p>
        </div>
      </div>
    </footer>
  );
};
