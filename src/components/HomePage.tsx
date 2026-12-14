import React from 'react';
import { ArrowRight, ChefHat, Clock, ShieldCheck, Truck } from 'lucide-react';
import type { MenuItem } from '../types';
import { formatNaira } from '../types';
import type { AppView } from './Navbar';
import { SafeImage } from './SafeImage';
import { CateringInquiryForm } from './CateringInquiryForm';

interface HomePageProps {
  featuredItems: MenuItem[];
  onNavigate: (view: AppView) => void;
  onSelectDishToOrder: (itemId: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  featuredItems,
  onNavigate,
  onSelectDishToOrder,
}) => {
  const displayFeatured = featuredItems.slice(0, 3);

  return (
    <div className="bg-[#FFF8ED]">
      {/* Section 1: Editorial Hero Split Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 lg:pt-12 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2">
            <div className="space-y-6">
              <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#650D1B]">
                SWEET AND HONEY CATERING
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.1] text-[#171313]">
                Sweet Taste, <span className="italic text-[#650D1B]">Golden Moments.</span>
              </h1>
              <p className="text-base sm:text-lg text-[#171313]/80 leading-relaxed max-w-xl">
                From smoky firewood-style Party Jollof and royal Egusi pots to wildflower
                honey-glazed suya platters, SWEET AND HONEY CATERING delivers unforgettable
                Nigerian hospitality straight to your table.
              </p>
            </div>

            <div className="pt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold tracking-wider text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] border border-[#D4AF37]/50 rounded-md transition-colors min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
              >
                <span>ORDER NOW</span>
                <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-semibold text-[#650D1B] border border-[#650D1B]/25 hover:border-[#650D1B] hover:bg-[#F5EAD8]/60 rounded-md transition-colors min-h-[48px]"
              >
                Track Existing Order
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[380px] rounded-xl overflow-hidden border border-[#D4AF37]/40 shadow-sm bg-[#171313]">
              <SafeImage
                src="/src/assets/images/hero_catering_feast_1796038165046.jpg"
                alt="SWEET AND HONEY CATERING royal Nigerian catering banquet spread"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#171313]/85 via-[#171313]/40 to-transparent p-6 sm:p-8">
                <p className="text-xs font-medium tracking-wider uppercase text-[#D4AF37]">
                  Curated Bowls · Family Coolers · Banquet Trays
                </p>
                <p className="font-serif text-lg sm:text-xl text-[#FFF8ED] mt-1">
                  Freshly prepared daily in our Victoria Island flagship kitchen.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Culinary Promise Strip */}
        <div className="mt-10 pt-8 border-t border-[#171313]/10 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#650D1B]">
              <ChefHat className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-sm font-semibold">Made Fresh to Order</span>
            </div>
            <p className="text-xs text-[#171313]/70">
              Handcrafted daily with prime meats and organic spices
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#650D1B]">
              <Clock className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-sm font-semibold">Scheduled Precision</span>
            </div>
            <p className="text-xs text-[#171313]/70">
              Choose exact delivery dates and two-hour arrival windows
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#650D1B]">
              <Truck className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-sm font-semibold">Lagos-Wide Dispatch</span>
            </div>
            <p className="text-xs text-[#171313]/70">
              Insulated hot delivery across Island & Mainland zones
            </p>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#650D1B]">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-sm font-semibold">Paystack Protected</span>
            </div>
            <p className="text-xs text-[#171313]/70">
              Instant checkout verification and live order tracking
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Signature Collection */}
      <section className="bg-[#F5EAD8]/60 border-y border-[#171313]/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] uppercase text-[#650D1B]">
                Signature Selections
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#171313] mt-1">
                Beloved Dishes from Our Kitchen
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('order')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#650D1B] hover:text-[#4A0813] border-b border-[#D4AF37] pb-1 self-start sm:self-auto"
            >
              <span>Explore Full Menu</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {displayFeatured.map((item) => {
              const lowestPrice = Math.min(...item.portions.map((p) => p.price));
              return (
                <article
                  key={item.id}
                  className="bg-[#FFF8ED] rounded-xl border border-[#171313]/10 overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#F5EAD8] overflow-hidden">
                      <SafeImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-6 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-[#171313]/65">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.prepTime}</span>
                        <span aria-hidden="true">·</span>
                        <span className={item.available ? 'text-[#650D1B] font-medium' : 'text-[#171313]/50'}>
                          {item.available ? 'Available' : 'Sold Out'}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl font-bold text-[#171313] leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-sm text-[#171313]/75 leading-relaxed line-clamp-2">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3 border-t border-[#171313]/10 flex items-center justify-between gap-4">
                    <div>
                      <span className="block text-xs text-[#171313]/60">Starting from</span>
                      <span className="font-mono text-base font-semibold text-[#650D1B] tabular-nums">
                        {formatNaira(lowestPrice)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectDishToOrder(item.id)}
                      className="px-4 py-2 text-xs font-semibold tracking-wide text-[#FFF8ED] bg-[#650D1B] hover:bg-[#4A0813] rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Order Dish
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Craftsmanship, Hospitality & Catering Inquiry Form */}
      <section
        id="catering-inquiry"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20"
      >
        <div className="bg-[#650D1B] text-[#FFF8ED] rounded-2xl p-6 sm:p-10 lg:p-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center border border-[#D4AF37]/40">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-[0.18em] uppercase text-[#D4AF37]">
              The SWEET AND HONEY CATERING Standard
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold leading-tight">
              Crafted for Intimate Dinners, Boardrooms &amp; Grand Celebrations.
            </h2>
            <p className="text-sm sm:text-base text-[#FFF8ED]/85 leading-relaxed">
              Every bowl, cooler, and banquet platter is prepared by culinary specialists using
              authentic Nigerian ingredients, slow-simmered stocks, and our signature golden
              wildflower honey finish. Order online or send us an inquiry for bespoke events.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-4 rounded-xl bg-[#4A0813]/70 border border-[#D4AF37]/25">
                <p className="font-serif text-base font-semibold text-[#D4AF37]">
                  Flexible Portion Sizing
                </p>
                <p className="text-xs text-[#FFF8ED]/80 mt-1">
                  Single bowls, 2L family pots, 5L coolers, or 10L banquet trays.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#4A0813]/70 border border-[#D4AF37]/25">
                <p className="font-serif text-base font-semibold text-[#D4AF37]">
                  Real-Time Kitchen Tracking
                </p>
                <p className="text-xs text-[#FFF8ED]/80 mt-1">
                  Track every step from Order Received through Delivered.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#171313] bg-[#D4AF37] hover:bg-[#E5C76B] rounded-md transition-colors min-h-[44px]"
              >
                <span>ORDER NOW</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('track')}
                className="inline-flex items-center px-5 py-3 text-sm font-medium text-[#FFF8ED] border border-[#FFF8ED]/30 hover:border-[#D4AF37] rounded-md transition-colors min-h-[44px]"
              >
                Check Order Status
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <CateringInquiryForm />
          </div>
        </div>
      </section>
    </div>
  );
};
