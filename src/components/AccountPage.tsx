import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { DeliveryZone } from '../types';
import { formatNaira } from '../types';
import type { AppView } from './Navbar';

interface AccountPageProps {
  deliveryZones: DeliveryZone[];
  onNavigate: (view: AppView) => void;
  onTrackOrderNumber: (orderNumber: string) => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  deliveryZones,
  onNavigate,
  onTrackOrderNumber,
}) => {
  const {
    user,
    authReady,
    signingIn,
    authError,
    profile,
    privateInfo,
    userOrders,
    isBootstrappedAdmin,
    signInWithGoogle,
    signOutUser,
    saveDeliveryPreferences,
    clearAuthError,
  } = useAuth();

  const [phone, setPhone] = useState('');
  const [defaultAddress, setDefaultAddress] = useState('');
  const [preferredZoneId, setPreferredZoneId] = useState('');
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (privateInfo) {
      setPhone(privateInfo.phone || '');
      setDefaultAddress(privateInfo.defaultAddress || '');
      setPreferredZoneId(privateInfo.preferredZoneId || deliveryZones[0]?.id || '');
    }
  }, [privateInfo, deliveryZones]);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    setSavedNotice(false);
    try {
      await saveDeliveryPreferences({
        phone,
        defaultAddress,
        preferredZoneId,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSavingPrefs(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#171313]/70">
        Checking your SWEET AND HONEY CATERING account...
      </div>
    );
  }

  // Signed-Out Sign Up / Continue View
  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#D4AF37]/60 p-8 sm:p-10 shadow-sm space-y-6">
          <div className="text-center space-y-2.5">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#650D1B] text-[#D4AF37] flex items-center justify-center">
              <UserCheck className="w-7 h-7" />
            </div>
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
              SWEET AND HONEY CATERING
            </p>
            <h1 className="font-serif text-3xl font-bold text-[#171313]">
              Create Your Account
            </h1>
            <p className="text-sm text-[#171313]/75 max-w-md mx-auto leading-relaxed">
              Sign up with Google to save your Lagos delivery address, auto-fill checkout, and
              track every catering order in real time.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#650D1B]/10 border border-[#650D1B]/30 text-xs font-medium text-[#650D1B] flex items-center justify-between gap-2"
            >
              <span>{authError}</span>
              <button
                type="button"
                onClick={clearAuthError}
                className="underline font-semibold shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="space-y-4">
            <button
              type="button"
              disabled={signingIn}
              onClick={signInWithGoogle}
              className="w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] border border-[#D4AF37]/50 rounded-md transition-colors disabled:opacity-60 min-h-[48px]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#FFFFFF"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{signingIn ? 'Connecting with Google...' : 'Sign up with Google'}</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-[#171313]/10" />
              <span className="px-3 text-xs font-medium text-[#171313]/60">
                Already have an account?
              </span>
              <div className="flex-grow border-t border-[#171313]/10" />
            </div>

            <button
              type="button"
              disabled={signingIn}
              onClick={signInWithGoogle}
              className="w-full inline-flex items-center justify-center gap-3 px-6 py-3.5 text-sm font-semibold text-[#650D1B] bg-[#FFF8ED] hover:bg-[#F5EAD8] border border-[#650D1B]/30 rounded-md transition-colors disabled:opacity-60 min-h-[48px]"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#650D1B"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{signingIn ? 'Connecting with Google...' : 'Continue with Google'}</span>
            </button>
          </div>

          <div className="pt-4 border-t border-[#171313]/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#171313]/75">
            <div className="p-3.5 rounded-lg bg-[#FFF8ED] border border-[#171313]/8">
              <p className="font-semibold text-[#650D1B]">Saved Checkout Details</p>
              <p className="mt-1">Pre-fill your phone and address on future orders.</p>
            </div>
            <div className="p-3.5 rounded-lg bg-[#FFF8ED] border border-[#171313]/8">
              <p className="font-semibold text-[#650D1B]">Synced Order History</p>
              <p className="mt-1">Access past and active catering receipts anywhere.</p>
            </div>
          </div>

          <p className="text-center text-xs text-[#171313]/60">
            Prefer to browse first?{' '}
            <button
              type="button"
              onClick={() => onNavigate('order')}
              className="font-semibold text-[#650D1B] hover:underline"
            >
              Continue to Online Menu
            </button>
          </p>
        </div>
      </div>
    );
  }

  // Signed-In Account Dashboard
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      {/* Profile Header */}
      <div className="bg-white rounded-2xl border border-[#D4AF37]/50 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile?.displayName || user.displayName || 'Account avatar'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border-2 border-[#D4AF37]"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#650D1B] text-[#D4AF37] font-serif text-xl font-bold flex items-center justify-center">
              {(profile?.displayName || user.displayName || 'G')[0]}
            </div>
          )}
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#650D1B]">
              SWEET AND HONEY CATERING · {isBootstrappedAdmin ? 'Administrator Account' : 'Member Account'}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#171313]">
              Welcome, {profile?.displayName || user.displayName || 'Valued Guest'}
            </h1>
            <p className="text-xs sm:text-sm text-[#171313]/70">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isBootstrappedAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#171313] bg-[#D4AF37] hover:bg-[#E5C76B] rounded-md transition-colors min-h-[40px]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={signOutUser}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#650D1B] border border-[#650D1B]/25 hover:bg-[#FFF8ED] rounded-md transition-colors min-h-[40px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Saved Delivery Preferences */}
        <form
          onSubmit={handleSavePrefs}
          className="lg:col-span-5 bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-7 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#650D1B]">
            <MapPin className="w-4 h-4 text-[#D4AF37]" />
            <h2 className="font-serif text-xl font-bold text-[#171313]">
              Saved Delivery Details
            </h2>
          </div>
          <p className="text-xs text-[#171313]/70">
            Your saved phone and address automatically pre-fill at checkout.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="acc-phone" className="block text-xs font-semibold text-[#171313]/80">
              Default Phone Number
            </label>
            <input
              id="acc-phone"
              type="tel"
              maxLength={40}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234 800 000 0000"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="acc-zone" className="block text-xs font-semibold text-[#171313]/80">
              Preferred Lagos Delivery Location
            </label>
            <select
              id="acc-zone"
              value={preferredZoneId}
              onChange={(e) => setPreferredZoneId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
            >
              {deliveryZones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.location} ({formatNaira(zone.fee)})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="acc-address" className="block text-xs font-semibold text-[#171313]/80">
              Default Street Address
            </label>
            <textarea
              id="acc-address"
              rows={3}
              maxLength={300}
              value={defaultAddress}
              onChange={(e) => setDefaultAddress(e.target.value)}
              placeholder="House number, street name, estate or landmark"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B]"
            />
          </div>

          {savedNotice && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#650D1B]">
              <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
              <span>Delivery details saved to your account.</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingPrefs}
            className="w-full py-3 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors min-h-[44px]"
          >
            {savingPrefs ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        {/* Synced Order History */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#171313]/10 p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#171313]/10 pb-4">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-[#650D1B]" />
              <h2 className="font-serif text-xl font-bold text-[#171313]">
                Your Order History
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('order')}
              className="text-xs font-semibold text-[#650D1B] hover:underline"
            >
              Place New Order
            </button>
          </div>

          {userOrders.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="font-serif text-lg font-bold text-[#171313]">
                No orders saved to this account yet
              </p>
              <p className="text-xs sm:text-sm text-[#171313]/70 max-w-sm mx-auto">
                Orders you place while signed in appear here automatically with live status updates.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="px-5 py-2.5 text-xs font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md"
              >
                ORDER NOW
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {userOrders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 rounded-xl bg-[#FFF8ED]/60 border border-[#171313]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#171313]/65">
                      <span className="font-mono font-bold text-[#650D1B]">
                        {ord.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(ord.createdAtIso).toLocaleDateString('en-NG')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#171313]">{ord.status}</span>
                    </div>
                    <p className="text-sm font-medium text-[#171313]">
                      {ord.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                    </p>
                    <p className="text-xs text-[#171313]/65">
                      {ord.deliveryLocation} · {ord.preferredDate} ({ord.preferredTime})
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="font-mono text-base font-bold text-[#650D1B] tabular-nums">
                      {formatNaira(ord.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onTrackOrderNumber(ord.orderNumber)}
                      className="px-3.5 py-1.5 text-xs font-semibold text-[#650D1B] bg-white border border-[#650D1B]/25 hover:bg-[#F5EAD8] rounded-md"
                    >
                      Track Order
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
