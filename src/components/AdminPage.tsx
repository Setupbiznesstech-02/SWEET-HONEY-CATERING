import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { DeliveryZone, MenuItem, Order, OrderStatus, PaymentStatus } from '../types';
import { ORDER_TRACKING_STEPS, formatNaira } from '../types';

interface AdminPageProps {
  menuItems: MenuItem[];
  onRefreshPublicData: () => Promise<void>;
}

type AdminTab = 'incoming' | 'history' | 'menu' | 'delivery';

export const AdminPage: React.FC<AdminPageProps> = ({ menuItems, onRefreshPublicData }) => {
  const [authStatus, setAuthStatus] = useState<{
    loading: boolean;
    configured: boolean;
    envOverride: boolean;
    authenticated: boolean;
  }>({
    loading: true,
    configured: true,
    envOverride: false,
    authenticated: false,
  });

  // Security: Bearer token stored strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('incoming');
  const [orders, setOrders] = useState<Order[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');

  // Local editable drafts for portion prices and zone fees
  const [priceDrafts, setPriceDrafts] = useState<Record<string, Record<string, string>>>({});
  const [zoneFeeDrafts, setZoneFeeDrafts] = useState<Record<string, { fee: string; window: string }>>({});
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('');
  const [newZoneWindow, setNewZoneWindow] = useState('60 - 75 mins');

  const checkAuthStatus = async (tokenOverride?: string | null) => {
    const token = tokenOverride !== undefined ? tokenOverride : adminToken;
    try {
      const res = await fetch('/api/admin/auth-status', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      setAuthStatus({
        loading: false,
        configured: Boolean(data.configured),
        envOverride: Boolean(data.envOverride),
        authenticated: Boolean(data.authenticated),
      });
    } catch {
      setAuthStatus((prev) => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const loadAdminData = async (token: string) => {
    setLoadingData(true);
    try {
      const [ordersRes, zonesRes] = await Promise.all([
        fetch('/api/admin/orders', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/delivery-zones', { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (ordersRes.status === 401 || zonesRes.status === 401) {
        setAdminToken(null);
        setAuthStatus((prev) => ({ ...prev, authenticated: false }));
        return;
      }

      const ordersData = await ordersRes.json();
      const zonesData = await zonesRes.json();
      if (ordersData.orders) setOrders(ordersData.orders);
      if (zonesData.zones) {
        setZones(zonesData.zones);
        const drafts: Record<string, { fee: string; window: string }> = {};
        for (const z of zonesData.zones as DeliveryZone[]) {
          drafts[z.id] = { fee: String(z.fee), window: z.estimatedWindow };
        }
        setZoneFeeDrafts(drafts);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (adminToken && authStatus.authenticated) {
      loadAdminData(adminToken);
    }
  }, [adminToken, authStatus.authenticated]);

  useEffect(() => {
    const drafts: Record<string, Record<string, string>> = {};
    for (const item of menuItems) {
      drafts[item.id] = {};
      for (const p of item.portions) {
        drafts[item.id][p.id] = String(p.price);
      }
    }
    setPriceDrafts(drafts);
  }, [menuItems]);

  const showToast = (msg: string) => {
    setActionMessage(msg);
    window.setTimeout(() => setActionMessage(null), 3000);
  };

  const handleClaimPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passcodeInput.length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Could not save admin passcode.');
      }
      setAdminToken(data.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setAuthStatus({ loading: false, configured: true, envOverride: false, authenticated: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Invalid passcode.');
      }
      setAdminToken(data.token);
      setPasscodeInput('');
      setAuthStatus((prev) => ({ ...prev, authenticated: true }));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (adminToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      }).catch(() => {});
    }
    setAdminToken(null);
    setAuthStatus((prev) => ({ ...prev, authenticated: false }));
  };

  const updateOrder = async (
    orderId: string,
    payload: {
      adminDecision?: 'accepted' | 'rejected';
      status?: OrderStatus;
      paymentStatus?: PaymentStatus;
    },
    successText: string,
  ) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast(successText);
    }
  };

  const toggleDishAvailability = async (item: MenuItem) => {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/menu/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ available: !item.available }),
    });
    if (res.ok) {
      await onRefreshPublicData();
      showToast(`${item.name} marked ${!item.available ? 'Available' : 'Sold Out'}.`);
    }
  };

  const saveDishPrices = async (item: MenuItem) => {
    if (!adminToken) return;
    const itemDrafts = priceDrafts[item.id] || {};
    const portionsPayload = item.portions.map((p) => ({
      id: p.id,
      price: Number(itemDrafts[p.id] ?? p.price),
    }));
    const res = await fetch(`/api/admin/menu/${encodeURIComponent(item.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ portions: portionsPayload }),
    });
    if (res.ok) {
      await onRefreshPublicData();
      showToast(`Updated Naira pricing for ${item.name}.`);
    }
  };

  const saveDeliveryZone = async (zone: DeliveryZone, activeOverride?: boolean) => {
    if (!adminToken) return;
    const draft = zoneFeeDrafts[zone.id];
    const fee = Number(draft?.fee ?? zone.fee);
    const estimatedWindow = draft?.window ?? zone.estimatedWindow;
    const res = await fetch(`/api/admin/delivery-zones/${encodeURIComponent(zone.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        fee,
        estimatedWindow,
        active: activeOverride !== undefined ? activeOverride : zone.active,
      }),
    });
    const data = await res.json();
    if (res.ok && data.zone) {
      setZones((prev) => prev.map((z) => (z.id === zone.id ? data.zone : z)));
      await onRefreshPublicData();
      showToast(`Saved delivery settings for ${zone.location}.`);
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken || !newZoneName.trim()) return;
    const res = await fetch('/api/admin/delivery-zones', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        location: newZoneName.trim(),
        fee: Number(newZoneFee),
        estimatedWindow: newZoneWindow.trim(),
      }),
    });
    const data = await res.json();
    if (res.ok && data.zone) {
      setZones((prev) => [...prev, data.zone]);
      setZoneFeeDrafts((prev) => ({
        ...prev,
        [data.zone.id]: { fee: String(data.zone.fee), window: data.zone.estimatedWindow },
      }));
      setNewZoneName('');
      setNewZoneFee('');
      await onRefreshPublicData();
      showToast(`Added delivery zone: ${data.zone.location}.`);
    }
  };

  const incomingOrders = useMemo(
    () => orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Rejected'),
    [orders],
  );

  const historyOrders = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return orders
      .filter((o) => o.status === 'Delivered' || o.status === 'Rejected')
      .filter((o) => {
        if (!q) return true;
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.email.toLowerCase().includes(q)
        );
      });
  }, [orders, historySearch]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Rejected')
        .reduce((sum, o) => sum + o.total, 0),
    [orders],
  );

  const pendingReviewCount = useMemo(
    () => orders.filter((o) => o.adminDecision === 'pending' && o.status !== 'Rejected').length,
    [orders],
  );

  if (authStatus.loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#171313]/70">
        Verifying administrator session...
      </div>
    );
  }

  // --- First-Run Claim or Sign-In Screen ---
  if (!authStatus.authenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 sm:py-20">
        <div className="bg-white rounded-2xl border border-[#D4AF37]/50 p-8 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#650D1B] text-[#D4AF37] flex items-center justify-center">
              <KeyRound className="w-6 h-6" />
            </div>
            <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#650D1B]">
              SWEET AND HONEY CATERING
            </p>
            <h1 className="font-serif text-2xl font-bold text-[#171313]">
              {authStatus.configured
                ? 'Administrator Sign In'
                : 'Claim Administrator Passcode'}
            </h1>
            <p className="text-xs sm:text-sm text-[#171313]/70">
              {authStatus.configured
                ? 'Enter your kitchen administrator passcode to manage orders, availability, and delivery charges.'
                : 'Set your owner passcode to secure the SWEET AND HONEY CATERING order management portal.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#650D1B]/10 border border-[#650D1B]/30 text-xs font-medium text-[#650D1B]"
            >
              {authError}
            </div>
          )}

          {authStatus.configured ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#171313]/80">
                  Administrator Passcode
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter passcode"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors min-h-[46px]"
              >
                {authSubmitting ? 'Signing In...' : 'Access Order Management'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleClaimPasscode} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="claim-pass" className="block text-xs font-semibold text-[#171313]/80">
                  Create Admin Passcode (min 6 characters)
                </label>
                <input
                  id="claim-pass"
                  type="password"
                  required
                  minLength={6}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Choose a strong passcode"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="claim-confirm" className="block text-xs font-semibold text-[#171313]/80">
                  Confirm Passcode
                </label>
                <input
                  id="claim-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[44px]"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-3 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors min-h-[46px]"
              >
                {authSubmitting ? 'Securing Portal...' : 'Save Passcode & Open Portal'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Admin Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#171313]/10">
        <div>
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
            SWEET AND HONEY CATERING · Business Owner Console
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#171313]">
            Order &amp; Kitchen Management
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => adminToken && loadAdminData(adminToken)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#171313] bg-white border border-[#171313]/15 rounded-md hover:bg-[#F5EAD8] min-h-[40px]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#650D1B] bg-white border border-[#650D1B]/25 rounded-md hover:bg-[#FFF8ED] min-h-[40px]"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-[#171313]/10 p-5">
          <p className="text-xs text-[#171313]/65">Awaiting Acceptance</p>
          <p className="font-mono text-2xl font-bold text-[#650D1B] tabular-nums mt-1">
            {pendingReviewCount}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#171313]/10 p-5">
          <p className="text-xs text-[#171313]/65">Active Kitchen Orders</p>
          <p className="font-mono text-2xl font-bold text-[#171313] tabular-nums mt-1">
            {incomingOrders.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#171313]/10 p-5">
          <p className="text-xs text-[#171313]/65">Total Orders Logged</p>
          <p className="font-mono text-2xl font-bold text-[#171313] tabular-nums mt-1">
            {orders.length}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#171313]/10 p-5">
          <p className="text-xs text-[#171313]/65">Gross Order Value</p>
          <p className="font-mono text-2xl font-bold text-[#650D1B] tabular-nums mt-1">
            {formatNaira(totalRevenue)}
          </p>
        </div>
      </div>

      {actionMessage && (
        <div className="p-3.5 rounded-lg bg-[#650D1B] text-[#FFF8ED] text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#D4AF37]" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#171313]/10">
        {(
          [
            { id: 'incoming', label: `Incoming Orders (${incomingOrders.length})` },
            { id: 'history', label: `Order History (${historyOrders.length})` },
            { id: 'menu', label: 'Food Availability & Prices' },
            { id: 'delivery', label: 'Delivery Charges' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-semibold rounded-t-lg whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-[#650D1B] text-[#650D1B] bg-white'
                : 'border-transparent text-[#171313]/65 hover:text-[#171313]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Incoming & Active Orders */}
      {activeTab === 'incoming' && (
        <div className="space-y-5">
          {incomingOrders.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#171313]/10 p-10 text-center text-sm text-[#171313]/70">
              All incoming orders have been completed or archived.
            </div>
          ) : (
            incomingOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-xl border border-[#171313]/12 p-6 space-y-5"
              >
                {/* Order Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#171313]/10">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#171313]/70">
                      <span className="font-mono font-bold text-sm text-[#650D1B]">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(order.createdAt).toLocaleString('en-NG')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#171313]">
                        Payment: {order.paymentStatus}
                      </span>
                      {order.paymentReference && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{order.paymentReference}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-[#171313]">
                      {order.customerName}
                    </h3>
                  </div>

                  {/* Quick Decision & Payment Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {order.adminDecision === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            updateOrder(
                              order.id,
                              { adminDecision: 'accepted' },
                              `Order ${order.orderNumber} accepted & confirmed.`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md min-h-[38px]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateOrder(
                              order.id,
                              { adminDecision: 'rejected' },
                              `Order ${order.orderNumber} rejected.`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#650D1B] border border-[#650D1B]/30 hover:bg-[#FFF8ED] rounded-md min-h-[38px]"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}

                    {order.paymentStatus !== 'Confirmed' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateOrder(
                            order.id,
                            { paymentStatus: 'Confirmed' },
                            `Payment confirmed for ${order.orderNumber}.`,
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#171313] bg-[#D4AF37]/30 hover:bg-[#D4AF37]/50 border border-[#D4AF37] rounded-md min-h-[38px]"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#650D1B]" />
                        <span>Confirm Payment</span>
                      </button>
                    )}

                    <select
                      aria-label={`Update status for ${order.orderNumber}`}
                      value={order.status}
                      onChange={(e) =>
                        updateOrder(
                          order.id,
                          { status: e.target.value as OrderStatus },
                          `${order.orderNumber} moved to ${e.target.value}.`,
                        )
                      }
                      className="px-3 py-2 text-xs font-semibold bg-[#FFF8ED] border border-[#171313]/20 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[38px]"
                    >
                      {ORDER_TRACKING_STEPS.map((step) => (
                        <option key={step} value={step}>
                          {step}
                        </option>
                      ))}
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-sm">
                  <div className="lg:col-span-5 space-y-2 bg-[#FFF8ED]/70 p-4 rounded-lg border border-[#171313]/8">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#650D1B]">
                      Customer &amp; Delivery Details
                    </p>
                    <p>
                      <span className="text-[#171313]/60">Phone:</span>{' '}
                      <span className="font-medium">{order.phone}</span>
                    </p>
                    <p>
                      <span className="text-[#171313]/60">Email:</span>{' '}
                      <span className="font-medium">{order.email}</span>
                    </p>
                    <p>
                      <span className="text-[#171313]/60">Fulfillment:</span>{' '}
                      <span className="capitalize font-medium">{order.fulfillmentType}</span> —{' '}
                      {order.deliveryLocation}
                    </p>
                    <p>
                      <span className="text-[#171313]/60">Address:</span> {order.deliveryAddress}
                    </p>
                    <p>
                      <span className="text-[#171313]/60">Schedule:</span>{' '}
                      <span className="font-semibold text-[#650D1B]">
                        {order.preferredDate} · {order.preferredTime}
                      </span>
                    </p>
                    {order.instructions && (
                      <p className="pt-1 text-xs text-[#171313]/80 italic">
                        Note: &ldquo;{order.instructions}&rdquo;
                      </p>
                    )}
                  </div>

                  <div className="lg:col-span-7 space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#171313]/60">
                      Ordered Food &amp; Quantities
                    </p>
                    <div className="divide-y divide-[#171313]/8 border border-[#171313]/10 rounded-lg">
                      {order.items.map((item) => (
                        <div
                          key={`${item.menuItemId}::${item.portionId}`}
                          className="px-4 py-2.5 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-semibold text-[#171313]">{item.name}</p>
                            <p className="text-xs text-[#171313]/65">
                              {item.portionLabel} × {item.quantity}
                            </p>
                          </div>
                          <span className="font-mono font-semibold tabular-nums">
                            {formatNaira(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      ))}
                      <div className="px-4 py-2.5 bg-[#FFF8ED]/60 flex items-center justify-between text-xs text-[#171313]/75">
                        <span>Delivery Charge</span>
                        <span className="font-mono tabular-nums">
                          {formatNaira(order.deliveryFee)}
                        </span>
                      </div>
                      <div className="px-4 py-3 bg-[#FFF8ED] flex items-center justify-between font-bold">
                        <span>Order Total</span>
                        <span className="font-mono text-base text-[#650D1B] tabular-nums">
                          {formatNaira(order.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Order History */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#171313]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search history by order number or customer..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B]"
            />
          </div>

          <div className="bg-white rounded-xl border border-[#171313]/10 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#171313]/10 bg-[#FFF8ED]/70 text-xs uppercase tracking-wider text-[#171313]/70">
                  <th className="py-3.5 px-4">Order #</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Final Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#171313]/10">
                {historyOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#171313]/60">
                      No completed or rejected orders match your search.
                    </td>
                  </tr>
                ) : (
                  historyOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-[#FFF8ED]/40">
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#650D1B]">
                        {order.orderNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#171313]">{order.customerName}</p>
                        <p className="text-xs text-[#171313]/65">{order.phone}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#171313]/80">
                        {order.items.map((i) => `${i.name} (${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold tabular-nums">
                        {formatNaira(order.total)}
                      </td>
                      <td className="py-3.5 px-4 text-xs">{order.paymentStatus}</td>
                      <td className="py-3.5 px-4 font-semibold text-xs text-[#650D1B]">
                        {order.status}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Food Availability & Pricing */}
      {activeTab === 'menu' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {menuItems.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-[#171313]/10 p-6 space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#171313]/60">{item.category}</p>
                  <h3 className="font-serif text-lg font-bold text-[#171313]">{item.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => toggleDishAvailability(item)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                    item.available
                      ? 'bg-[#650D1B] text-[#FFF8ED] border-[#650D1B]'
                      : 'bg-[#F5EAD8] text-[#171313] border-[#171313]/20'
                  }`}
                >
                  {item.available ? 'Available (Click to Pause)' : 'Sold Out (Click to Enable)'}
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#171313]/10">
                {item.portions.map((portion) => (
                  <div
                    key={portion.id}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-[#171313]/80 truncate">{portion.label}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-xs text-[#171313]/55">₦</span>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        aria-label={`Price for ${item.name} ${portion.label}`}
                        value={priceDrafts[item.id]?.[portion.id] ?? portion.price}
                        onChange={(e) =>
                          setPriceDrafts((prev) => ({
                            ...prev,
                            [item.id]: {
                              ...(prev[item.id] || {}),
                              [portion.id]: e.target.value,
                            },
                          }))
                        }
                        className="w-28 px-2.5 py-1.5 text-right font-mono text-sm bg-[#FFF8ED]/60 border border-[#171313]/15 rounded-md tabular-nums"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => saveDishPrices(item)}
                className="w-full py-2.5 text-xs font-semibold text-[#650D1B] border border-[#650D1B]/30 hover:bg-[#FFF8ED] rounded-md transition-colors"
              >
                Save Portion Prices
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Delivery Charges */}
      {activeTab === 'delivery' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#171313]/10 divide-y divide-[#171313]/10">
            {zones.map((zone) => {
              const draft = zoneFeeDrafts[zone.id] ?? {
                fee: String(zone.fee),
                window: zone.estimatedWindow,
              };
              return (
                <div
                  key={zone.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-serif text-base font-bold text-[#171313]">
                      {zone.location}
                    </h3>
                    <p className="text-xs text-[#171313]/65">
                      Status: {zone.active ? 'Active on Checkout' : 'Disabled'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-[#171313]/65">Fee (₦):</span>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={draft.fee}
                        onChange={(e) =>
                          setZoneFeeDrafts((prev) => ({
                            ...prev,
                            [zone.id]: { ...draft, fee: e.target.value },
                          }))
                        }
                        className="w-28 px-3 py-2 font-mono text-sm bg-[#FFF8ED]/60 border border-[#171313]/15 rounded-md tabular-nums"
                      />
                    </div>

                    <input
                      type="text"
                      value={draft.window}
                      onChange={(e) =>
                        setZoneFeeDrafts((prev) => ({
                          ...prev,
                          [zone.id]: { ...draft, window: e.target.value },
                        }))
                      }
                      aria-label={`Estimated window for ${zone.location}`}
                      className="w-36 px-3 py-2 text-xs bg-[#FFF8ED]/60 border border-[#171313]/15 rounded-md"
                    />

                    <button
                      type="button"
                      onClick={() => saveDeliveryZone(zone)}
                      className="px-4 py-2 text-xs font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md"
                    >
                      Save Fee
                    </button>

                    <button
                      type="button"
                      onClick={() => saveDeliveryZone(zone, !zone.active)}
                      className="px-3.5 py-2 text-xs font-semibold text-[#171313] border border-[#171313]/20 hover:bg-[#F5EAD8] rounded-md"
                    >
                      {zone.active ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddZone}
            className="bg-white rounded-xl border border-[#171313]/10 p-6 space-y-4"
          >
            <h3 className="font-serif text-lg font-bold text-[#171313]">
              Add New Delivery Location
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                type="text"
                required
                value={newZoneName}
                onChange={(e) => setNewZoneName(e.target.value)}
                placeholder="Location Name (e.g. Banana Island)"
                className="px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md"
              />
              <input
                type="number"
                required
                min={0}
                step={500}
                value={newZoneFee}
                onChange={(e) => setNewZoneFee(e.target.value)}
                placeholder="Delivery Fee (₦)"
                className="px-3.5 py-2.5 font-mono text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md"
              />
              <input
                type="text"
                value={newZoneWindow}
                onChange={(e) => setNewZoneWindow(e.target.value)}
                placeholder="Window (e.g. 45 - 60 mins)"
                className="px-3.5 py-2.5 text-sm bg-[#FFF8ED]/50 border border-[#171313]/15 rounded-md"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md"
            >
              <Plus className="w-4 h-4" />
              <span>Add Delivery Zone</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
