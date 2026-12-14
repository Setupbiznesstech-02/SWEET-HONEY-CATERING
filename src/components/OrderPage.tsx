import React, { useMemo, useState } from 'react';
import { Check, Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { FoodCategory, FoodPortion, MenuItem } from '../types';
import { FOOD_CATEGORIES, formatNaira } from '../types';
import { SafeImage } from './SafeImage';

interface OrderPageProps {
  menuItems: MenuItem[];
  loading: boolean;
  highlightedItemId?: string | null;
  onAddToCart: (item: MenuItem, portion: FoodPortion, quantity: number) => void;
  cartCount: number;
  cartSubtotal: number;
  onOpenCart: () => void;
}

interface DishCardProps {
  item: MenuItem;
  highlighted: boolean;
  onAddToCart: (item: MenuItem, portion: FoodPortion, quantity: number) => void;
}

const DishCard: React.FC<DishCardProps> = ({ item, highlighted, onAddToCart }) => {
  const [selectedPortionId, setSelectedPortionId] = useState<string>(item.portions[0]?.id ?? '');
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState(false);

  const selectedPortion =
    item.portions.find((p) => p.id === selectedPortionId) ?? item.portions[0];

  const handleAdd = () => {
    if (!item.available || !selectedPortion) return;
    onAddToCart(item, selectedPortion, quantity);
    setJustAdded(true);
    setQuantity(1);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article
      className={`bg-white rounded-xl border transition-all duration-200 flex flex-col justify-between overflow-hidden ${
        highlighted
          ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/40 shadow-md'
          : 'border-[#171313]/10 hover:shadow-md'
      }`}
    >
      <div>
        <div className="relative aspect-[4/3] bg-[#F5EAD8] overflow-hidden">
          <SafeImage
            src={item.imageUrl}
            alt={item.name}
            className={`w-full h-full object-cover transition-transform duration-300 ${
              item.available ? 'hover:scale-[1.02]' : 'grayscale opacity-75'
            }`}
          />
          {!item.available && (
            <div className="absolute inset-0 bg-[#171313]/55 flex items-center justify-center p-4">
              <span className="px-4 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#171313] text-[#FFF8ED] border border-[#D4AF37]/50 rounded-md">
                Currently Sold Out
              </span>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Clean unboxed metadata */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#171313]/65">
            <div className="flex items-center gap-2 truncate">
              <span>{item.category}</span>
              <span aria-hidden="true">·</span>
              <span>{item.prepTime}</span>
            </div>
            <span
              className={`font-semibold whitespace-nowrap shrink-0 ${
                item.available ? 'text-[#650D1B]' : 'text-[#171313]/50'
              }`}
            >
              {item.available ? 'Available Now' : 'Unavailable'}
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-serif text-xl font-bold text-[#171313] leading-snug">
              {item.name}
            </h3>
            <p className="text-sm text-[#171313]/75 leading-relaxed">{item.description}</p>
          </div>

          {/* Portion & Size Selection */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#171313]/75 uppercase tracking-wide">
                Select Portion Size
              </span>
              {selectedPortion && (
                <span className="text-xs text-[#171313]/60">{selectedPortion.servings}</span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {item.portions.map((portion) => {
                const active = portion.id === selectedPortion?.id;
                return (
                  <button
                    key={portion.id}
                    type="button"
                    disabled={!item.available}
                    onClick={() => setSelectedPortionId(portion.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left rounded-lg border text-xs sm:text-sm transition-colors min-h-[42px] ${
                      active
                        ? 'border-[#650D1B] bg-[#FFF8ED] text-[#171313] font-semibold'
                        : 'border-[#171313]/12 bg-white text-[#171313]/80 hover:border-[#D4AF37]'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <span className="truncate">{portion.label}</span>
                    <span className="font-mono font-semibold text-[#650D1B] tabular-nums whitespace-nowrap shrink-0">
                      {formatNaira(portion.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Quantity + Add to Cart */}
      <div className="px-5 sm:px-6 pb-5 sm:pb-6 pt-4 border-t border-[#171313]/10 bg-[#FFF8ED]/50 flex items-center justify-between gap-3">
        <div className="inline-flex items-center border border-[#171313]/15 bg-white rounded-md">
          <button
            type="button"
            disabled={!item.available || quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            className="w-10 h-11 flex items-center justify-center text-[#171313] hover:bg-[#F5EAD8] disabled:opacity-40 transition-colors rounded-l-md"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="w-9 text-center font-mono text-sm font-semibold tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            disabled={!item.available || quantity >= 50}
            onClick={() => setQuantity((q) => Math.min(50, q + 1))}
            aria-label="Increase quantity"
            className="w-10 h-11 flex items-center justify-center text-[#171313] hover:bg-[#F5EAD8] disabled:opacity-40 transition-colors rounded-r-md"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          disabled={!item.available}
          onClick={handleAdd}
          className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-md transition-all min-h-[44px] whitespace-nowrap ${
            !item.available
              ? 'bg-[#171313]/15 text-[#171313]/50 cursor-not-allowed'
              : justAdded
              ? 'bg-[#D4AF37] text-[#171313]'
              : 'bg-[#650D1B] text-[#FFF8ED] hover:bg-[#4A0813]'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-4 h-4" />
              <span>Added to Cart</span>
            </>
          ) : (
            <span>
              {item.available && selectedPortion
                ? `Add · ${formatNaira(selectedPortion.price * quantity)}`
                : 'Sold Out'}
            </span>
          )}
        </button>
      </div>
    </article>
  );
};

export const OrderPage: React.FC<OrderPageProps> = ({
  menuItems,
  loading,
  highlightedItemId,
  onAddToCart,
  cartCount,
  cartSubtotal,
  onOpenCart,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | FoodCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (onlyAvailable && !item.available) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [menuItems, selectedCategory, searchQuery, onlyAvailable]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#171313]/10">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
            SWEET AND HONEY CATERING · Online Ordering
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#171313]">
            Curated Menu &amp; Banquet Ordering
          </h1>
          <p className="text-sm sm:text-base text-[#171313]/75 max-w-2xl">
            Select your preferred dish, portion size, and quantity. All prices are displayed in
            Nigerian Naira (₦) and prepared fresh to order.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCart}
          className="inline-flex items-center justify-between gap-4 px-5 py-3 bg-[#171313] text-[#FFF8ED] hover:bg-[#2a2323] rounded-lg border border-[#D4AF37]/40 transition-colors self-start md:self-auto min-h-[48px]"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <ShoppingBag className="w-4 h-4 text-[#D4AF37]" />
            <span>View Cart ({cartCount})</span>
          </span>
          <span className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
            {formatNaira(cartSubtotal)}
          </span>
        </button>
      </div>

      {/* Category Navigation & Search Toolbar */}
      <div className="py-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
            role="tablist"
            aria-label="Food categories"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'All'}
              onClick={() => setSelectedCategory('All')}
              className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                selectedCategory === 'All'
                  ? 'bg-[#650D1B] text-[#FFF8ED]'
                  : 'bg-[#F5EAD8]/80 text-[#171313] hover:bg-[#F5EAD8]'
              }`}
            >
              All Dishes
            </button>
            {FOOD_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                  selectedCategory === category
                    ? 'bg-[#650D1B] text-[#FFF8ED]'
                    : 'bg-[#F5EAD8]/80 text-[#171313] hover:bg-[#F5EAD8]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Search & Availability Filter */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="relative min-w-[240px] sm:w-72">
              <Search className="w-4 h-4 text-[#171313]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Cake, Shawarma, Meat Pie, Puff-Puff, Jollof..."
                aria-label="Search food menu"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-[#171313]/15 rounded-md focus:outline-none focus:border-[#650D1B] min-h-[42px]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyAvailable((prev) => !prev)}
              className={`px-3.5 py-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
                onlyAvailable
                  ? 'bg-[#650D1B] text-[#FFF8ED] border-[#650D1B]'
                  : 'bg-white text-[#171313]/80 border-[#171313]/15 hover:border-[#650D1B]'
              }`}
            >
              {onlyAvailable ? 'Showing Available Only' : 'Available Only'}
            </button>
          </div>
        </div>
      </div>

      {/* Dish Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 py-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-[460px] rounded-xl bg-[#F5EAD8]/50 border border-[#171313]/10 animate-pulse"
            />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#171313]/10 p-12 text-center space-y-3 my-6">
          <p className="font-serif text-2xl font-bold text-[#171313]">No dishes matched your search</p>
          <p className="text-sm text-[#171313]/70">
            Try clearing your search term or switching back to all food categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              setOnlyAvailable(false);
            }}
            className="mt-2 px-5 py-2.5 text-sm font-semibold text-[#FFF8ED] bg-[#650D1B] rounded-md hover:bg-[#4A0813]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <AnimatePresence mode="popLayout">
          <motion.div
            layout
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 pt-2 pb-12"
          >
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <DishCard
                  item={item}
                  highlighted={highlightedItemId === item.id}
                  onAddToCart={onAddToCart}
                />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
};
