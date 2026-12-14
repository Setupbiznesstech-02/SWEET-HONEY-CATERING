import React, { useState } from 'react';
import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { BrandEmblem } from './BrandLogo';
import { useAuth } from '../contexts/AuthContext';

export type AppView = 'home' | 'order' | 'checkout' | 'track' | 'admin' | 'account';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenInquiry: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  onOpenInquiry,
  cartCount,
  onOpenCart,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, profile } = useAuth();
  const firstName = (profile?.displayName || user?.displayName || '').trim().split(' ')[0];

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  const navLinkClass = (view: AppView) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
      currentView === view
        ? 'text-[#650D1B] border-[#D4AF37]'
        : 'text-[#171313]/75 border-transparent hover:text-[#650D1B] hover:border-[#D4AF37]/50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FFF8ED]/95 backdrop-blur-md border-b border-[#171313]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-md py-1"
        >
          <BrandEmblem className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
          <span className="font-serif text-sm sm:text-base lg:text-lg font-bold tracking-wide text-[#650D1B] whitespace-nowrap shrink-0">
            SWEET AND HONEY CATERING
          </span>
        </button>

        {/* Zone 2: Clean single-line text links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
          <button type="button" onClick={() => handleNav('home')} className={navLinkClass('home')}>
            Home
          </button>
          <button type="button" onClick={() => handleNav('order')} className={navLinkClass('order')}>
            Order Menu
          </button>
          <button type="button" onClick={() => handleNav('track')} className={navLinkClass('track')}>
            Track Order
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenInquiry();
              setMobileMenuOpen(false);
            }}
            className="text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 text-[#171313]/75 border-transparent hover:text-[#650D1B] hover:border-[#D4AF37]/50"
          >
            Inquiries
          </button>
          <button type="button" onClick={() => handleNav('admin')} className={navLinkClass('admin')}>
            Admin
          </button>
        </nav>

        {/* Zone 3: Sign Up + Cart + Prominent ORDER NOW CTA */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('account')}
            aria-label={user ? 'Open your account' : 'Sign up or continue with Google'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] ${
              currentView === 'account'
                ? 'bg-[#650D1B] text-[#FFF8ED] border-[#650D1B]'
                : 'text-[#171313] border-[#171313]/15 bg-white/70 hover:bg-white'
            }`}
          >
            <User className={`w-4 h-4 ${currentView === 'account' ? 'text-[#D4AF37]' : 'text-[#650D1B]'}`} strokeWidth={1.8} />
            <span className="max-w-[90px] truncate">
              {user ? (firstName || 'Account') : 'Sign Up'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="relative inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#171313] border border-[#171313]/15 bg-white/70 hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            <ShoppingBag className="w-4 h-4 text-[#650D1B]" strokeWidth={1.8} />
            <span className="hidden sm:inline">Cart</span>
            <span className="tabular-nums font-semibold text-[#650D1B]">{cartCount}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('order')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-xs sm:text-sm font-semibold tracking-wider text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] border border-[#D4AF37]/40 rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
          >
            ORDER NOW
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#171313]/15 text-[#171313] hover:bg-[#F5EAD8] transition-colors shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#171313]/10 bg-[#FFF8ED] px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#171313] hover:bg-[#F5EAD8] rounded-md"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('order')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#171313] hover:bg-[#F5EAD8] rounded-md"
          >
            Order Menu
          </button>
          <button
            type="button"
            onClick={() => handleNav('track')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#171313] hover:bg-[#F5EAD8] rounded-md"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenInquiry();
              setMobileMenuOpen(false);
            }}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#171313] hover:bg-[#F5EAD8] rounded-md"
          >
            Event Inquiries
          </button>
          <button
            type="button"
            onClick={() => handleNav('account')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#171313] hover:bg-[#F5EAD8] rounded-md"
          >
            {user ? `My Account (${firstName || 'Profile'})` : 'Sign Up with Google'}
          </button>
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#171313] hover:bg-[#F5EAD8] rounded-md"
          >
            Admin Portal
          </button>
          <button
            type="button"
            onClick={() => handleNav('order')}
            className="w-full mt-2 px-4 py-3 text-sm font-semibold tracking-wider text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md"
          >
            ORDER NOW
          </button>
        </div>
      )}
    </header>
  );
};
