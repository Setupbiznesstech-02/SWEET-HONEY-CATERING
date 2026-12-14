import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  DeliveryZone,
  MenuItem,
  Order,
  OrderStatus,
} from '../src/types.ts';

export interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

export interface DatabaseSchema {
  menu: MenuItem[];
  deliveryZones: DeliveryZone[];
  orders: Order[];
  adminCredential: AdminCredential | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'catering-db.json');

export function buildCatalogMenu(): MenuItem[] {
  return [
    {
      id: 'smoky-party-jollof',
      name: 'Royal Smoky Party Jollof & Herb Chicken',
      category: 'Rice & Mains',
      description:
        'Slow-simmered firewood-style Nigerian Party Jollof rice finished with saffron butter, paired with honey-herb charred chicken thighs and sweet golden dodo.',
      imageUrl: '/src/assets/images/dish_party_jollof_1796038165411.jpg',
      available: true,
      featured: true,
      prepTime: '45 mins',
      portions: [
        { id: 'single', label: 'Single Executive Bowl', servings: 'Serves 1', price: 5000 },
        { id: '2l-bowl', label: '2 Litres Family Bowl', servings: 'Serves 4-5', price: 48000 },
        { id: '5l-cooler', label: '5 Litres Party Cooler', servings: 'Serves 10-12', price: 112000 },
        { id: '10l-banquet', label: '10 Litres Banquet Tray', servings: 'Serves 22-25', price: 215000 },
      ],
    },
    {
      id: 'fried-rice-chicken-combo',
      name: 'Golden Fried Rice & Peppered Chicken Combo',
      category: 'Rice & Mains',
      description:
        'Aromatic vegetable fried rice wok-tossed with sweet corn, prawns, and liver, served with crispy peppered chicken and creamy coleslaw.',
      imageUrl: '/assets/aistudio/IMG-20261130-WA0007_8703df6f.jpg',
      available: true,
      featured: false,
      prepTime: '40 mins',
      portions: [
        { id: 'single-combo', label: 'Single Combo Box + Coleslaw', servings: 'Serves 1', price: 5000 },
        { id: '2l-bowl', label: '2 Litres Family Bowl', servings: 'Serves 4-5', price: 45000 },
        { id: '5l-cooler', label: '5 Litres Party Cooler', servings: 'Serves 10-12', price: 105000 },
      ],
    },
    {
      id: 'golden-ofada-ayamase',
      name: 'Artisanal Ofada Rice & Designer Ayamase',
      category: 'Rice & Mains',
      description:
        'Aromatic locally harvested Ofada rice served with our slow-roasted green bell pepper Ayamase stew, tender assorted beef, boiled egg, and sweet plantain.',
      imageUrl: '/src/assets/images/dish_party_jollof_1796038165411.jpg',
      available: true,
      featured: false,
      prepTime: '50 mins',
      portions: [
        { id: 'single', label: 'Single Executive Bowl', servings: 'Serves 1', price: 6500 },
        { id: '2l-bowl', label: '2 Litres Family Bowl', servings: 'Serves 4-5', price: 54000 },
        { id: '5l-cooler', label: '5 Litres Party Cooler', servings: 'Serves 10-12', price: 128000 },
      ],
    },
    {
      id: 'royal-egusi-pounded-yam',
      name: 'Royal Egusi Soup & Silky Pounded Yam',
      category: 'Soups & Swallows',
      description:
        'Stone-ground melon seed Egusi simmered with palm oil, dry stockfish, braised prime beef, and fresh ugu leaves, paired with hand-beaten smooth pounded yam.',
      imageUrl: '/src/assets/images/dish_egusi_swallow_1796038166190.jpg',
      available: true,
      featured: true,
      prepTime: '55 mins',
      portions: [
        { id: 'single', label: 'Single Soup & Swallow', servings: 'Serves 1', price: 7500 },
        { id: '2l-pot', label: '2 Litres Soup Bowl + 4 Wraps', servings: 'Serves 4', price: 58000 },
        { id: '5l-pot', label: '5 Litres Event Pot + 10 Wraps', servings: 'Serves 10', price: 135000 },
      ],
    },
    {
      id: 'seafood-okra-ewedu',
      name: 'Lagos Lagoon Seafood Okra & Swallow',
      category: 'Soups & Swallows',
      description:
        'Freshly diced okra rich with Atlantic jumbo prawns, croaker fillet, calamari, and crab, seasoned with traditional iru and served with your choice of swallow.',
      imageUrl: '/src/assets/images/dish_egusi_swallow_1796038166190.jpg',
      available: true,
      featured: false,
      prepTime: '60 mins',
      portions: [
        { id: 'single', label: 'Single Seafood Bowl', servings: 'Serves 1', price: 12500 },
        { id: '2l-pot', label: '2 Litres Seafood Pot', servings: 'Serves 4', price: 78000 },
        { id: '5l-pot', label: '5 Litres Feast Pot', servings: 'Serves 10', price: 185000 },
      ],
    },
    {
      id: 'signature-small-chops',
      name: 'Champagne Gold Small Chops Platter',
      category: 'Small Chops & Pastries',
      description:
        'Hand-folded spiced beef samosas, crisp vegetable spring rolls, warm honey-dusted puff-puff, mosa, and peppered gizzard or chicken skewers.',
      imageUrl: '/src/assets/images/dish_small_chops_1796038166330.jpg',
      available: true,
      featured: true,
      prepTime: '30 mins',
      portions: [
        { id: 'individual-pack', label: 'Individual Takeaway Pack', servings: 'Serves 1', price: 2500 },
        { id: 'solo-box', label: 'Executive Tasting Box', servings: 'Serves 2-3', price: 8500 },
        { id: 'medium-tray', label: 'Celebration Tray (40 pcs)', servings: 'Serves 6-8', price: 28000 },
        { id: 'grand-platter', label: 'Grand Banquet Platter (100 pcs)', servings: 'Serves 18-20', price: 55000 },
      ],
    },
    {
      id: 'golden-honey-puff-puff',
      name: 'Warm Honey-Glazed Puff-Puff',
      category: 'Small Chops & Pastries',
      description:
        'Fluffy, golden-fried Nigerian puff-puff balls lightly spiced with nutmeg, dusted with powdered sugar, and finished with wildflower honey drizzle.',
      imageUrl: '/src/assets/images/dish_puff_puff_basket_1796039532730.jpg',
      available: true,
      featured: false,
      prepTime: '20 mins',
      portions: [
        { id: 'cup-10', label: 'Classic Takeaway Cup (10 pcs)', servings: 'Serves 1-2', price: 1000 },
        { id: 'box-20', label: 'Honey-Glazed Box (20 pcs)', servings: 'Serves 3-4', price: 2500 },
        { id: 'tray-50', label: 'Celebration Bowl (50 pcs)', servings: 'Serves 10', price: 6000 },
      ],
    },
    {
      id: 'flaky-beef-meat-pie',
      name: 'Golden Flaky Beef Meat Pie',
      category: 'Small Chops & Pastries',
      description:
        'Buttery, oven-baked shortcrust pastry generously stuffed with seasoned minced beef, diced Irish potatoes, sweet carrots, and caramelized onions.',
      imageUrl: '/src/assets/images/dish_meat_pie_pastries_1796039532674.jpg',
      available: true,
      featured: false,
      prepTime: '25 mins',
      portions: [
        { id: 'single-pie', label: 'Single Meat Pie', servings: '1 piece', price: 1500 },
        { id: 'box-4', label: 'Family Pastry Box (4 pcs)', servings: '4 pieces', price: 5800 },
        { id: 'tray-12', label: 'Event Box (12 pcs)', servings: '12 pieces', price: 16800 },
      ],
    },
    {
      id: 'golden-sausage-roll',
      name: 'Savory Butter-Crust Sausage Roll',
      category: 'Small Chops & Pastries',
      description:
        'Tender herb-seasoned beef sausage wrapped in crisp, golden puff pastry brushed with farm egg glaze and cracked black pepper.',
      imageUrl: '/src/assets/images/dish_meat_pie_pastries_1796039532674.jpg',
      available: true,
      featured: false,
      prepTime: '20 mins',
      portions: [
        { id: 'single-roll', label: 'Single Sausage Roll', servings: '1 piece', price: 1000 },
        { id: 'box-6', label: 'Snack Box (6 pcs)', servings: '6 pieces', price: 5800 },
        { id: 'box-12', label: 'Party Box (12 pcs)', servings: '12 pieces', price: 11000 },
      ],
    },
    {
      id: 'golden-egg-roll',
      name: 'Crisp Golden Nigerian Egg Roll',
      category: 'Small Chops & Pastries',
      description:
        'Whole boiled farm egg encased in lightly sweetened, pillowy golden dough fried crisp on the outside and soft within.',
      imageUrl: '/src/assets/images/dish_nigerian_egg_roll_1796047022379.jpg',
      available: true,
      featured: false,
      prepTime: '20 mins',
      portions: [
        { id: 'single-egg-roll', label: 'Single Egg Roll', servings: '1 piece', price: 500 },
        { id: 'pack-4', label: 'Snack Pack (4 pcs)', servings: '4 pieces', price: 3500 },
        { id: 'box-12', label: 'Office Box (12 pcs)', servings: '12 pieces', price: 10200 },
      ],
    },
    {
      id: 'crunchy-chin-chin-jar',
      name: 'Honey-Butter Crunchy Chin Chin',
      category: 'Small Chops & Pastries',
      description:
        'Bite-sized golden chin chin gently spiced with warm nutmeg and butter, packed crisp in airtight freshness jars.',
      imageUrl: '/src/assets/images/dish_small_chops_1796038166330.jpg',
      available: true,
      featured: false,
      prepTime: '15 mins',
      portions: [
        { id: 'jar-300', label: '300g Freshness Jar', servings: 'Serves 2-3', price: 2500 },
        { id: 'jar-600', label: '600g Family Jar', servings: 'Serves 5-6', price: 4800 },
        { id: 'hamper-4', label: 'Gift Basket (4 Family Jars)', servings: 'Event Pack', price: 18500 },
      ],
    },
    {
      id: 'sweet-plantain-chips',
      name: 'Crispy Sweet Plantain Chips',
      category: 'Small Chops & Pastries',
      description:
        'Thinly sliced ripe and semi-ripe plantain crisps kettle-fried golden with a pinch of sea salt.',
      imageUrl: '/src/assets/images/dish_small_chops_1796038166330.jpg',
      available: true,
      featured: false,
      prepTime: '15 mins',
      portions: [
        { id: 'pouch-250', label: '250g Snack Pouch', servings: 'Serves 1-2', price: 1500 },
        { id: 'jar-500', label: '500g Sharing Jar', servings: 'Serves 4', price: 3000 },
        { id: 'carton-12', label: 'Event Carton (12 Packs)', servings: 'Event Pack', price: 16500 },
      ],
    },
    {
      id: 'chicken-beef-shawarma',
      name: 'Toasted Chicken & Sausage Shawarma Wrap',
      category: 'Shawarma & Grills',
      description:
        'Char-grilled marinated chicken breast, juicy sausages, crisp cabbage, carrots, and signature honey-garlic cream sauce toasted in warm Lebanese flatbread.',
      imageUrl: '/src/assets/images/dish_shawarma_wrap_1796039531515.jpg',
      available: true,
      featured: true,
      prepTime: '20 mins',
      portions: [
        { id: 'classic', label: 'Classic Chicken Shawarma (1 Sausage)', servings: '1 wrap', price: 3500 },
        { id: 'double-sausage', label: 'Double Sausage Chicken Shawarma', servings: '1 large wrap', price: 4500 },
        { id: 'jumbo-mixed', label: 'Jumbo Beef & Chicken Special', servings: 'Extra loaded', price: 5500 },
      ],
    },
    {
      id: 'peppered-rotisserie-chicken',
      name: 'Spicy Peppered & Honey-Herb Chicken',
      category: 'Shawarma & Grills',
      description:
        'Succulent fried or oven-rotisserie chicken glazed in smoky ata rodo pepper sauce with a subtle touch of wildflower honey and sliced red onions.',
      imageUrl: '/src/assets/images/dish_peppered_chicken_1796039532568.jpg',
      available: true,
      featured: false,
      prepTime: '35 mins',
      portions: [
        { id: 'per-piece', label: 'Single Peppered Chicken Portion', servings: '1 large cut', price: 3000 },
        { id: 'half-chicken', label: 'Half Rotisserie Chicken', servings: 'Serves 2-3', price: 8500 },
        { id: 'whole-chicken', label: 'Whole Rotisserie / Peppered Chicken', servings: 'Serves 4-5', price: 16500 },
      ],
    },
    {
      id: 'peppered-turkey-wings',
      name: 'Smoked Peppered Turkey Wings',
      category: 'Shawarma & Grills',
      description:
        'Slow-braised, char-finished turkey wings tossed in rich habanero pepper sauce and caramelized onions.',
      imageUrl: '/src/assets/images/dish_peppered_chicken_1796039532568.jpg',
      available: true,
      featured: false,
      prepTime: '40 mins',
      portions: [
        { id: 'single-wing', label: 'Single Turkey Portion', servings: 'Serves 1', price: 4500 },
        { id: 'box-5', label: 'Sharing Box (5 pcs)', servings: 'Serves 4-5', price: 21500 },
        { id: 'platter-12', label: 'Party Platter (12 pcs)', servings: 'Serves 10', price: 48000 },
      ],
    },
    {
      id: 'honey-suya-grill-platter',
      name: 'Sweet & Honey Signature Grill Platter',
      category: 'Shawarma & Grills',
      description:
        'Wildflower honey-chili glazed lamb chops and chicken quarters alongside authentic spiced beef suya skewers, grilled king prawns, and rosemary yam wedges.',
      imageUrl: '/src/assets/images/dish_honey_suya_platter_1796038167116.jpg',
      available: true,
      featured: true,
      prepTime: '45 mins',
      portions: [
        { id: 'duo-slate', label: 'Duo Grill Slate', servings: 'Serves 2', price: 32000 },
        { id: 'family-board', label: 'Celebration Grill Board', servings: 'Serves 5-6', price: 76000 },
        { id: 'banquet-feast', label: 'VIP Banquet Grill Feast', servings: 'Serves 12', price: 165000 },
      ],
    },
    {
      id: 'peppered-asun-goat',
      name: 'Smoked Honey-Chili Asun (Peppered Goat)',
      category: 'Shawarma & Grills',
      description:
        'Char-roasted tender goat meat tossed in spicy ata rodo habanero, sweet red onions, and a kiss of pure wildflower honey.',
      imageUrl: '/assets/aistudio/IMG-20261130-WA0008_81e8cf91.jpg',
      available: true,
      featured: false,
      prepTime: '40 mins',
      portions: [
        { id: 'single-asun', label: 'Single Tasting Portion', servings: 'Serves 1', price: 3500 },
        { id: 'medium-pan', label: 'Medium Sharing Pan', servings: 'Serves 3-4', price: 22000 },
        { id: 'party-pan', label: 'Party Celebration Pan', servings: 'Serves 8-10', price: 55000 },
      ],
    },
    {
      id: 'grilled-tiger-prawns',
      name: 'Char-Grilled Garlic Honey Tiger Prawns',
      category: 'Shawarma & Grills',
      description:
        'Jumbo Atlantic tiger prawns brushed with garlic-butter, rosemary, and golden honey chili glaze over open flame.',
      imageUrl: '/src/assets/images/dish_honey_suya_platter_1796038167116.jpg',
      available: true,
      featured: false,
      prepTime: '30 mins',
      portions: [
        { id: 'skewer-4', label: 'Single Skewer Pack (4 Prawns)', servings: 'Serves 1', price: 8500 },
        { id: 'platter-12', label: 'Sharing Platter (12 Prawns)', servings: 'Serves 3-4', price: 24000 },
        { id: 'banquet-30', label: 'Banquet Tray (30 Prawns)', servings: 'Serves 8-10', price: 58000 },
      ],
    },
    {
      id: 'celebration-honey-cake',
      name: 'Velvet & Honey Caramel Celebration Cake',
      category: 'Cakes & Sweet Treats',
      description:
        'Rich chocolate & velvet celebration sponge layered with silky cocoa buttercream, chocolate drip glaze, and festive topper.',
      imageUrl: '/assets/aistudio/IMG-20261130-WA0006_e07cce2f.jpg',
      available: true,
      featured: true,
      prepTime: '30 mins (Slices) / Pre-order Tiers',
      portions: [
        { id: 'cake-slice', label: 'Patisserie Cake Slice', servings: '1 generous slice', price: 5500 },
        { id: '6-inch', label: '6-Inch Celebration Cake', servings: 'Serves 8-10', price: 18500 },
        { id: '8-inch', label: '8-Inch Double-Layer Luxury Cake', servings: 'Serves 15-20', price: 35000 },
        { id: 'two-tier', label: 'VIP Two-Tier Banquet Cake', servings: 'Serves 35+', price: 65000 },
      ],
    },
    {
      id: 'honey-berry-yogurt-parfait',
      name: 'Honey-Berry Greek Yogurt & Granola Parfait',
      category: 'Cakes & Sweet Treats',
      description:
        'Thick chilled Greek yogurt layered with toasted honey oat granola, fresh strawberries, blueberries, pineapple chunks, and pure wildflower honey.',
      imageUrl: '/src/assets/images/dish_parfait_ice_cream_1796039532741.jpg',
      available: true,
      featured: false,
      prepTime: '15 mins',
      portions: [
        { id: 'cup-350', label: 'Classic Parfait Cup (350ml)', servings: 'Serves 1', price: 3500 },
        { id: 'cup-500', label: 'Gourmet Large Parfait (500ml)', servings: 'Serves 1-2', price: 5500 },
        { id: 'brunch-6', label: 'Brunch Pack (6 Cups)', servings: 'Serves 6', price: 30000 },
      ],
    },
    {
      id: 'artisanal-ice-cream',
      name: 'Artisanal Vanilla Bean & Berry Ice Cream',
      category: 'Cakes & Sweet Treats',
      description:
        'Velvety hand-churned strawberry cream, Madagascar vanilla bean, and honey-praline ice cream packed cold in insulated tubs.',
      imageUrl: '/src/assets/images/dish_strawberry_ice_cream_1796045330115.jpg',
      available: true,
      featured: false,
      prepTime: '15 mins',
      portions: [
        { id: 'cup-single', label: 'Single Creamery Cup (2 Scoops)', servings: 'Serves 1', price: 3300 },
        { id: 'pint-creation', label: 'Signature Creation Pint', servings: 'Serves 2-3', price: 5500 },
        { id: 'family-1l', label: 'Family Insulated Tub (1 Litre)', servings: 'Serves 6-8', price: 14500 },
      ],
    },
    {
      id: 'chilled-zobo-elixir',
      name: 'Chilled Pineapple-Ginger Zobo Drink',
      category: 'Cakes & Sweet Treats',
      description:
        'Slow-steeped ruby hibiscus Zobo infused with fresh ripe pineapple, cloves, and fiery ginger served ice-cold.',
      imageUrl: '/src/assets/images/dish_zobo_parfait_1796038166727.jpg',
      available: true,
      featured: false,
      prepTime: '15 mins',
      portions: [
        { id: 'bottle-500', label: 'Single Chilled Bottle (500ml)', servings: 'Serves 1', price: 1500 },
        { id: 'pack-6', label: 'Family 6-Pack (500ml each)', servings: 'Serves 6', price: 8500 },
        { id: 'crate-12', label: 'Event Crate (12 Bottles)', servings: 'Serves 12', price: 16500 },
      ],
    },
    {
      id: 'honey-caramel-tartlets',
      name: 'Spiced Honey Caramel Tartlets',
      category: 'Cakes & Sweet Treats',
      description:
        'Crisp golden shortcrust pastry shells filled with velvety spiced honey caramel custard, whipped cream, and toasted pecans.',
      imageUrl: '/src/assets/images/dish_zobo_parfait_1796038166727.jpg',
      available: true,
      featured: false,
      prepTime: '25 mins',
      portions: [
        { id: 'box-4', label: 'Tasting Box (4 Tartlets)', servings: 'Serves 2-4', price: 5500 },
        { id: 'box-12', label: 'Celebration Box (12 Tartlets)', servings: 'Serves 8-12', price: 15500 },
        { id: 'tray-24', label: 'Banquet Dessert Tray (24 pcs)', servings: 'Serves 20+', price: 30000 },
      ],
    },
  ];
}

function createSeedData(): DatabaseSchema {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();
  const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000).toISOString().slice(0, 10);
  const today = now.toISOString().slice(0, 10);

  const menu = buildCatalogMenu();

  const deliveryZones: DeliveryZone[] = [
    { id: 'vi-ikoyi', location: 'Victoria Island & Ikoyi', fee: 4500, estimatedWindow: '45 - 60 mins', active: true },
    { id: 'lekki-p1', location: 'Lekki Phase 1', fee: 4000, estimatedWindow: '45 - 60 mins', active: true },
    { id: 'lekki-chevron', location: 'Lekki Phase 2 / Chevron / Osapa', fee: 5500, estimatedWindow: '60 - 75 mins', active: true },
    { id: 'ajah-sangotedo', location: 'Ajah & Sangotedo', fee: 7000, estimatedWindow: '75 - 90 mins', active: true },
    { id: 'ikeja-gra', location: 'Ikeja & Ikeja GRA', fee: 5500, estimatedWindow: '60 - 80 mins', active: true },
    { id: 'surulere-yaba', location: 'Surulere & Yaba', fee: 5000, estimatedWindow: '60 - 75 mins', active: true },
    { id: 'gbagada-maryland', location: 'Gbagada & Maryland', fee: 5000, estimatedWindow: '60 - 75 mins', active: true },
  ];

  const orders: Order[] = [
    {
      id: 'ord-seed-1',
      orderNumber: 'SHC-2026-8412',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(1),
      customerName: 'Adunni Adeyemi',
      phone: '+234 803 412 8890',
      email: 'adunni.adeyemi@example.com',
      fulfillmentType: 'delivery',
      deliveryZoneId: 'vi-ikoyi',
      deliveryLocation: 'Victoria Island & Ikoyi',
      deliveryAddress: '14 Bourdillon Road, Old Ikoyi, Lagos',
      preferredDate: today,
      preferredTime: '1:00 PM - 3:00 PM',
      instructions: 'Please ring the gate bell for security clearance. Mild spice on the suya.',
      items: [
        {
          menuItemId: 'smoky-party-jollof',
          name: 'Royal Smoky Party Jollof & Herb Chicken',
          imageUrl: '/src/assets/images/dish_party_jollof_1796038165411.jpg',
          portionId: '5l-cooler',
          portionLabel: '5 Litres Party Cooler',
          unitPrice: 112000,
          quantity: 1,
        },
        {
          menuItemId: 'signature-small-chops',
          name: 'Champagne Gold Small Chops Platter',
          imageUrl: '/src/assets/images/dish_small_chops_1796038166330.jpg',
          portionId: 'medium-tray',
          portionLabel: 'Celebration Tray (40 pcs)',
          unitPrice: 28000,
          quantity: 2,
        },
      ],
      subtotal: 168000,
      deliveryFee: 4500,
      total: 172500,
      status: 'Preparing Your Food',
      adminDecision: 'accepted',
      paymentStatus: 'Paid (Paystack)',
      paymentReference: 'PSK-SHC-841201',
      paystackMode: 'live',
      statusHistory: [
        { status: 'Order Received', timestamp: hoursAgo(2), note: 'Order placed online via SWEET AND HONEY CATERING' },
        { status: 'Order Confirmed', timestamp: hoursAgo(1.5), note: 'Accepted by kitchen lead & Paystack verified' },
        { status: 'Preparing Your Food', timestamp: hoursAgo(1), note: 'Chefs are preparing your dishes fresh' },
      ],
    },
    {
      id: 'ord-seed-2',
      orderNumber: 'SHC-2026-8419',
      createdAt: hoursAgo(0.4),
      updatedAt: hoursAgo(0.4),
      customerName: 'Chukwudi Okafor',
      phone: '+234 809 772 1904',
      email: 'c.okafor@example.com',
      fulfillmentType: 'delivery',
      deliveryZoneId: 'lekki-p1',
      deliveryLocation: 'Lekki Phase 1',
      deliveryAddress: '28 Admiralty Way, Lekki Phase 1, Lagos',
      preferredDate: tomorrow,
      preferredTime: '3:00 PM - 5:00 PM',
      instructions: 'Executive boardroom lunch — include extra honey-chili dip on the side.',
      items: [
        {
          menuItemId: 'honey-suya-grill-platter',
          name: 'Sweet & Honey Signature Grill Platter',
          imageUrl: '/src/assets/images/dish_honey_suya_platter_1796038167116.jpg',
          portionId: 'family-board',
          portionLabel: 'Celebration Grill Board',
          unitPrice: 76000,
          quantity: 1,
        },
        {
          menuItemId: 'celebration-honey-cake',
          name: 'Velvet & Honey Caramel Celebration Cake',
          imageUrl: '/src/assets/images/dish_celebration_cake_1796039532479.jpg',
          portionId: '8-inch',
          portionLabel: '8-Inch Double-Layer Luxury Cake',
          unitPrice: 35000,
          quantity: 1,
        },
      ],
      subtotal: 111000,
      deliveryFee: 4000,
      total: 115000,
      status: 'Order Received',
      adminDecision: 'pending',
      paymentStatus: 'Paid (Paystack)',
      paymentReference: 'PSK-SHC-841902',
      paystackMode: 'live',
      statusHistory: [
        { status: 'Order Received', timestamp: hoursAgo(0.4), note: 'Awaiting kitchen review' },
      ],
    },
    {
      id: 'ord-seed-3',
      orderNumber: 'SHC-2026-7903',
      createdAt: hoursAgo(28),
      updatedAt: hoursAgo(24),
      customerName: 'Folake Balogun',
      phone: '+234 812 550 3311',
      email: 'folake.balogun@example.com',
      fulfillmentType: 'pickup',
      deliveryZoneId: 'pickup',
      deliveryLocation: 'Kitchen Pickup (Victoria Island)',
      deliveryAddress: 'SWEET AND HONEY CATERING Flagship Kitchen',
      preferredDate: today,
      preferredTime: '11:00 AM - 1:00 PM',
      instructions: 'Driver will arrive in a silver SUV for pickup.',
      items: [
        {
          menuItemId: 'royal-egusi-pounded-yam',
          name: 'Royal Egusi Soup & Silky Pounded Yam',
          imageUrl: '/src/assets/images/dish_egusi_swallow_1796038166190.jpg',
          portionId: '2l-pot',
          portionLabel: '2 Litres Soup Bowl + 4 Wraps',
          unitPrice: 58000,
          quantity: 1,
        },
      ],
      subtotal: 58000,
      deliveryFee: 0,
      total: 58000,
      status: 'Delivered',
      adminDecision: 'accepted',
      paymentStatus: 'Confirmed',
      paymentReference: 'PSK-SHC-790301',
      paystackMode: 'live',
      statusHistory: [
        { status: 'Order Received', timestamp: hoursAgo(28) },
        { status: 'Order Confirmed', timestamp: hoursAgo(27.5) },
        { status: 'Preparing Your Food', timestamp: hoursAgo(26) },
        { status: 'Ready for Dispatch', timestamp: hoursAgo(25) },
        { status: 'Out for Delivery', timestamp: hoursAgo(24.5) },
        { status: 'Delivered', timestamp: hoursAgo(24), note: 'Handed over and confirmed by customer' },
      ],
    },
  ];

  return {
    menu,
    deliveryZones,
    orders,
    adminCredential: null,
  };
}

let cachedDb: DatabaseSchema | null = null;

function ensureDbLoaded(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    persistDb(seed);
    cachedDb = seed;
    return cachedDb;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const parsed = JSON.parse(raw) as DatabaseSchema;

  // Ensure any newly introduced catalog items/categories are synced without overwriting admin customizations on existing items
  const catalog = buildCatalogMenu();
  const categorySet = new Set(catalog.map((c) => c.category));
  const legacyCategoryMap: Record<string, MenuItem['category']> = {
    'Small Chops & Starters': 'Small Chops & Pastries',
    'Honey & Suya Grills': 'Shawarma & Grills',
    'Drinks & Desserts': 'Cakes & Sweet Treats',
  };
  let mutated = false;

  const legacyIdsToReplace = new Set(['zobo-honey-puff-pairing', 'peppered-asun-prawns']);
  const filteredMenu = parsed.menu.filter((item) => {
    if (legacyIdsToReplace.has(item.id)) {
      mutated = true;
      return false;
    }
    return true;
  });
  parsed.menu = filteredMenu;

  for (const item of parsed.menu) {
    if (!categorySet.has(item.category)) {
      const match = catalog.find((c) => c.id === item.id);
      const mapped = match?.category ?? legacyCategoryMap[item.category as string];
      if (mapped) {
        item.category = mapped;
        mutated = true;
      }
    }
    if (
      item.id === 'signature-small-chops' &&
      !item.portions.some((p) => p.id === 'individual-pack')
    ) {
      const match = catalog.find((c) => c.id === 'signature-small-chops');
      if (match) {
        item.portions = match.portions;
        mutated = true;
      }
    }
    if (
      item.id === 'crunchy-chin-chin-jar' &&
      item.name !== 'Honey-Butter Crunchy Chin Chin'
    ) {
      const match = catalog.find((c) => c.id === 'crunchy-chin-chin-jar');
      if (match) {
        item.name = match.name;
        item.description = match.description;
        mutated = true;
      }
    }
    if (
      item.id === 'celebration-honey-cake' ||
      item.id === 'artisanal-ice-cream' ||
      item.id === 'fried-rice-chicken-combo' ||
      item.id === 'golden-egg-roll' ||
      item.id === 'peppered-asun-goat'
    ) {
      const match = catalog.find((c) => c.id === item.id);
      if (match && item.imageUrl !== match.imageUrl) {
        item.imageUrl = match.imageUrl;
        item.description = match.description;
        mutated = true;
      }
    }
  }

  for (const catItem of catalog) {
    if (!parsed.menu.some((m) => m.id === catItem.id)) {
      parsed.menu.push(catItem);
      mutated = true;
    }
  }

  if (mutated) {
    persistDb(parsed);
  }

  cachedDb = parsed;
  return cachedDb;
}

function persistDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DB_PATH}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = data;
}

export function getDatabase(): DatabaseSchema {
  return ensureDbLoaded();
}

export function updateDatabase(mutator: (db: DatabaseSchema) => void): DatabaseSchema {
  const db = ensureDbLoaded();
  mutator(db);
  persistDb(db);
  return db;
}

export function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 9999);
  return `SHC-${year}-${suffix}`;
}

export function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

export function verifyPasscodeHash(passcode: string, cred: AdminCredential): boolean {
  const candidate = crypto.scryptSync(passcode, cred.salt, 64);
  const stored = Buffer.from(cred.hash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export const ALLOWED_ORDER_STATUSES: readonly OrderStatus[] = [
  'Order Received',
  'Order Confirmed',
  'Preparing Your Food',
  'Ready for Dispatch',
  'Out for Delivery',
  'Delivered',
  'Rejected',
] as const;
