import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { CartItem, DeliveryZone, FoodPortion, MenuItem, Order } from './types';
import { formatNaira } from './types';
import type { AppView } from './components/Navbar';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { OrderPage } from './components/OrderPage';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import { TrackOrderPage } from './components/TrackOrderPage';
import { AdminPage } from './components/AdminPage';
import { AccountPage } from './components/AccountPage';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('home');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [deliveryZones, setDeliveryZones] = useState<DeliveryZone[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [highlightedDishId, setHighlightedDishId] = useState<string | null>(null);
  const [recentOrderNumbers, setRecentOrderNumbers] = useState<string[]>([]);
  const [trackedOrderNumber, setTrackedOrderNumber] = useState<string | null>(null);
  const [toastNotification, setToastNotification] = useState<{
    title: string;
    detail: string;
  } | null>(null);

  const fetchPublicData = useCallback(async () => {
    try {
      const [menuRes, zonesRes] = await Promise.all([
        fetch('/api/menu'),
        fetch('/api/delivery-zones'),
      ]);
      const menuData = await menuRes.json();
      const zonesData = await zonesRes.json();

      if (Array.isArray(menuData.items)) {
        setMenuItems(menuData.items);
      }
      if (Array.isArray(zonesData.zones)) {
        setDeliveryZones(zonesData.zones);
        setSelectedZoneId((prev) =>
          prev && zonesData.zones.some((z: DeliveryZone) => z.id === prev)
            ? prev
            : zonesData.zones[0]?.id ?? '',
        );
      }
    } finally {
      setLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  const handleNavigate = (view: AppView) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenInquiry = () => {
    setCurrentView('home');
    window.setTimeout(() => {
      const el = document.getElementById('catering-inquiry');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleSelectDishToOrder = (itemId: string) => {
    setHighlightedDishId(itemId);
    handleNavigate('order');
    window.setTimeout(() => setHighlightedDishId(null), 3500);
  };

  // Prevent duplicate cart entries by merging matching menuItemId + portionId
  const handleAddToCart = (item: MenuItem, portion: FoodPortion, quantity: number) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (c) => c.menuItemId === item.id && c.portionId === portion.id,
      );
      if (existingIdx >= 0) {
        return prev.map((c, idx) =>
          idx === existingIdx
            ? { ...c, quantity: Math.min(50, c.quantity + quantity) }
            : c,
        );
      }
      return [
        ...prev,
        {
          menuItemId: item.id,
          name: item.name,
          imageUrl: item.imageUrl,
          portionId: portion.id,
          portionLabel: portion.label,
          unitPrice: portion.price,
          quantity,
        },
      ];
    });

    setToastNotification({
      title: `${item.name} added to bag`,
      detail: `${portion.label} × ${quantity} · ${formatNaira(portion.price * quantity)}`,
    });
    window.setTimeout(() => setToastNotification(null), 2600);
  };

  const handleUpdateQuantity = (menuItemId: string, portionId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menuItemId === menuItemId && item.portionId === portionId
            ? { ...item, quantity: item.quantity + delta }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (menuItemId: string, portionId: string) => {
    setCart((prev) =>
      prev.filter((item) => !(item.menuItemId === menuItemId && item.portionId === portionId)),
    );
  };

  const handleOrderCompleted = (order: Order) => {
    setCart([]);
    setRecentOrderNumbers((prev) => [order.orderNumber, ...prev]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const featuredItems = menuItems.filter((item) => item.featured);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF8ED] text-[#171313]">
      <Navbar
        currentView={currentView}
        onNavigate={handleNavigate}
        onOpenInquiry={handleOpenInquiry}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {currentView === 'home' && (
          <HomePage
            featuredItems={featuredItems.length > 0 ? featuredItems : menuItems}
            onNavigate={handleNavigate}
            onSelectDishToOrder={handleSelectDishToOrder}
          />
        )}

        {currentView === 'order' && (
          <OrderPage
            menuItems={menuItems}
            loading={loadingMenu}
            highlightedItemId={highlightedDishId}
            onAddToCart={handleAddToCart}
            cartCount={cartCount}
            cartSubtotal={cartSubtotal}
            onOpenCart={() => setCartOpen(true)}
          />
        )}

        {currentView === 'checkout' && (
          <CheckoutPage
            items={cart}
            deliveryZones={deliveryZones}
            selectedZoneId={selectedZoneId}
            onSelectZone={setSelectedZoneId}
            onOrderCompleted={handleOrderCompleted}
            onNavigate={handleNavigate}
          />
        )}

        {currentView === 'track' && (
          <TrackOrderPage
            recentOrderNumbers={recentOrderNumbers}
            initialOrderNumber={trackedOrderNumber}
          />
        )}

        {currentView === 'account' && (
          <AccountPage
            deliveryZones={deliveryZones}
            onNavigate={handleNavigate}
            onTrackOrderNumber={(orderNum) => {
              setTrackedOrderNumber(orderNum);
              handleNavigate('track');
            }}
          />
        )}

        {currentView === 'admin' && (
          <AdminPage menuItems={menuItems} onRefreshPublicData={fetchPublicData} />
        )}
      </main>

      <Footer onNavigate={handleNavigate} onOpenInquiry={handleOpenInquiry} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        deliveryZones={deliveryZones}
        selectedZoneId={selectedZoneId}
        onSelectZone={setSelectedZoneId}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => {
          setCartOpen(false);
          handleNavigate('checkout');
        }}
      />

      {/* Animated Add-to-Cart Confirmation Toast */}
      <AnimatePresence>
        {toastNotification && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-5 right-5 z-40 max-w-sm bg-[#171313] text-[#FFF8ED] border border-[#D4AF37]/60 rounded-xl px-4 py-3.5 shadow-xl flex items-center gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate">{toastNotification.title}</p>
              <p className="text-[11px] text-[#FFF8ED]/75 truncate">{toastNotification.detail}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setToastNotification(null);
                setCartOpen(true);
              }}
              className="text-xs font-semibold text-[#D4AF37] hover:underline whitespace-nowrap shrink-0"
            >
              View Bag
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
