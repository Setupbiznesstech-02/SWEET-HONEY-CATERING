import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  ALLOWED_ORDER_STATUSES,
  generateOrderNumber,
  getDatabase,
  hashPasscode,
  updateDatabase,
  verifyPasscodeHash,
} from './server/db.ts';
import type {
  AdminDecision,
  FulfillmentType,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
} from './src/types.ts';
import { FOOD_CATEGORIES } from './src/types.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const activeAdminTokens = new Map<string, { issuedAt: number; expiresAt: number }>();

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function signToken(): string {
  const raw = crypto.randomBytes(32).toString('hex');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('hex');
  return `${raw}.${sig}`;
}

function verifyBearerToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [raw, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(raw).digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  const session = activeAdminTokens.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    activeAdminTokens.delete(token);
    return false;
  }
  return true;
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction): void {
  if (!verifyBearerToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Ensure DB is initialized on startup
  getDatabase();

  // --- Public Endpoints ---

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, brand: 'SWEET AND HONEY CATERING' });
  });

  app.get('/api/menu', (_req, res) => {
    const db = getDatabase();
    res.json({
      items: db.menu,
      categories: FOOD_CATEGORIES,
    });
  });

  app.get('/api/delivery-zones', (_req, res) => {
    const db = getDatabase();
    res.json({
      zones: db.deliveryZones.filter((z) => z.active),
    });
  });

  app.get('/api/paystack/config', (_req, res) => {
    const publicKey = cleanString(process.env.VITE_PAYSTACK_PUBLIC_KEY, 128);
    const secretConfigured = Boolean(cleanString(process.env.PAYSTACK_SECRET_KEY, 128));
    res.json({
      publicKey: publicKey || null,
      liveEnabled: Boolean(publicKey && secretConfigured),
    });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const customerName = cleanString(body.customerName, 120);
    const phone = cleanString(body.phone, 40);
    const email = cleanString(body.email, 160).toLowerCase();
    const fulfillmentType: FulfillmentType = body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryZoneId = cleanString(body.deliveryZoneId, 64);
    const deliveryAddress = cleanString(body.deliveryAddress, 300);
    const preferredDate = cleanString(body.preferredDate, 32);
    const preferredTime = cleanString(body.preferredTime, 64);
    const instructions = cleanString(body.instructions, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (phone.length < 7) {
      res.status(400).json({ error: 'Please enter a valid phone number.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!preferredDate || !preferredTime) {
      res.status(400).json({ error: 'Please select a preferred delivery or pickup date and time.' });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 40) {
      res.status(400).json({ error: 'Your cart cannot be empty.' });
      return;
    }

    const db = getDatabase();

    let deliveryLocation = 'Kitchen Pickup (Victoria Island)';
    let deliveryFee = 0;
    let finalAddress = 'SWEET AND HONEY CATERING Flagship Kitchen';

    if (fulfillmentType === 'delivery') {
      const zone = db.deliveryZones.find((z) => z.id === deliveryZoneId && z.active);
      if (!zone) {
        res.status(400).json({ error: 'Please select an active delivery location.' });
        return;
      }
      if (deliveryAddress.length < 5) {
        res.status(400).json({ error: 'Please provide a complete street delivery address.' });
        return;
      }
      deliveryLocation = zone.location;
      deliveryFee = zone.fee;
      finalAddress = deliveryAddress;
    }

    // Recompute prices and validate availability strictly from database
    const mergedMap = new Map<string, OrderItem>();
    for (const rawItem of rawItems) {
      if (!rawItem || typeof rawItem !== 'object') {
        res.status(400).json({ error: 'Invalid cart item payload.' });
        return;
      }
      const itemObj = rawItem as Record<string, unknown>;
      const menuItemId = cleanString(itemObj.menuItemId, 80);
      const portionId = cleanString(itemObj.portionId, 80);
      const quantity = Number(itemObj.quantity);

      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        res.status(400).json({ error: 'Invalid item quantity.' });
        return;
      }

      const menuItem = db.menu.find((m) => m.id === menuItemId);
      if (!menuItem) {
        res.status(400).json({ error: 'One of the selected dishes was not found.' });
        return;
      }
      if (!menuItem.available) {
        res.status(400).json({ error: `"${menuItem.name}" is currently sold out.` });
        return;
      }
      const portion = menuItem.portions.find((p) => p.id === portionId);
      if (!portion) {
        res.status(400).json({ error: `Invalid portion selected for "${menuItem.name}".` });
        return;
      }

      const key = `${menuItem.id}::${portion.id}`;
      const existing = mergedMap.get(key);
      if (existing) {
        existing.quantity = Math.min(50, existing.quantity + quantity);
      } else {
        mergedMap.set(key, {
          menuItemId: menuItem.id,
          name: menuItem.name,
          imageUrl: menuItem.imageUrl,
          portionId: portion.id,
          portionLabel: portion.label,
          unitPrice: portion.price,
          quantity,
        });
      }
    }

    const validatedItems = Array.from(mergedMap.values());
    const subtotal = validatedItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const total = subtotal + deliveryFee;
    const nowIso = new Date().toISOString();

    let orderNumber = generateOrderNumber();
    while (db.orders.some((o) => o.orderNumber === orderNumber)) {
      orderNumber = generateOrderNumber();
    }

    const newOrder: Order = {
      id: crypto.randomUUID(),
      orderNumber,
      createdAt: nowIso,
      updatedAt: nowIso,
      customerName,
      phone,
      email,
      fulfillmentType,
      deliveryZoneId: fulfillmentType === 'pickup' ? 'pickup' : deliveryZoneId,
      deliveryLocation,
      deliveryAddress: finalAddress,
      preferredDate,
      preferredTime,
      instructions,
      items: validatedItems,
      subtotal,
      deliveryFee,
      total,
      status: 'Order Received',
      adminDecision: 'pending',
      paymentStatus: 'Pending',
      paymentReference: '',
      paystackMode: process.env.PAYSTACK_SECRET_KEY ? 'live' : 'test',
      statusHistory: [
        {
          status: 'Order Received',
          timestamp: nowIso,
          note: 'Order submitted to SWEET AND HONEY CATERING',
        },
      ],
    };

    updateDatabase((draft) => {
      draft.orders.unshift(newOrder);
    });

    res.status(201).json({ order: newOrder });
  });

  app.post('/api/paystack/initialize', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const orderId = cleanString(body.orderId, 80);
    if (!orderId) {
      res.status(400).json({ error: 'Order ID is required.' });
      return;
    }

    const db = getDatabase();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const reference = `SHC-PSK-${order.orderNumber.replace(/[^A-Z0-9]/g, '')}-${crypto.randomInt(100, 999)}`;
    const amountKobo = Math.round(order.total * 100);
    const secretKey = cleanString(process.env.PAYSTACK_SECRET_KEY, 160);

    if (secretKey) {
      try {
        const paystackRes = await fetch('https://api.paystack.co/transaction/initialize', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${secretKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            email: order.email,
            amount: amountKobo,
            currency: 'NGN',
            reference,
            metadata: {
              orderId: order.id,
              orderNumber: order.orderNumber,
              brand: 'SWEET AND HONEY CATERING',
            },
          }),
        });

        const payload = (await paystackRes.json()) as {
          status?: boolean;
          message?: string;
          data?: { authorization_url?: string; access_code?: string; reference?: string };
        };

        if (!paystackRes.ok || !payload.status || !payload.data) {
          res.status(502).json({ error: payload.message || 'Unable to initialize Paystack transaction.' });
          return;
        }

        const verifiedRef = payload.data.reference || reference;
        updateDatabase((draft) => {
          const target = draft.orders.find((o) => o.id === order.id);
          if (target) {
            target.paymentReference = verifiedRef;
            target.paystackMode = 'live';
            target.updatedAt = new Date().toISOString();
          }
        });

        res.json({
          mode: 'live',
          reference: verifiedRef,
          amountKobo,
          accessCode: payload.data.access_code,
          authorizationUrl: payload.data.authorization_url,
          email: order.email,
        });
        return;
      } catch {
        res.status(502).json({ error: 'Network error connecting to Paystack.' });
        return;
      }
    }

    // Paystack Test Sandbox mode when PAYSTACK_SECRET_KEY is not yet configured in environment
    updateDatabase((draft) => {
      const target = draft.orders.find((o) => o.id === order.id);
      if (target) {
        target.paymentReference = reference;
        target.paystackMode = 'test';
        target.updatedAt = new Date().toISOString();
      }
    });

    res.json({
      mode: 'test',
      reference,
      amountKobo,
      email: order.email,
    });
  });

  app.post('/api/paystack/verify', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const orderId = cleanString(body.orderId, 80);
    const reference = cleanString(body.reference, 120);

    if (!orderId || !reference) {
      res.status(400).json({ error: 'Order ID and payment reference are required.' });
      return;
    }

    const db = getDatabase();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const secretKey = cleanString(process.env.PAYSTACK_SECRET_KEY, 160);

    if (secretKey) {
      try {
        const verifyRes = await fetch(
          `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
          {
            headers: {
              Authorization: `Bearer ${secretKey}`,
            },
          },
        );
        const payload = (await verifyRes.json()) as {
          status?: boolean;
          message?: string;
          data?: { status?: string; amount?: number; reference?: string };
        };

        if (
          !verifyRes.ok ||
          !payload.status ||
          payload.data?.status !== 'success' ||
          (payload.data?.amount ?? 0) < Math.round(order.total * 100)
        ) {
          res.status(400).json({ error: payload.message || 'Paystack payment verification failed.' });
          return;
        }
      } catch {
        res.status(502).json({ error: 'Unable to verify transaction with Paystack.' });
        return;
      }
    } else {
      // Verify server-issued sandbox reference
      if (order.paymentReference !== reference) {
        res.status(400).json({ error: 'Invalid payment reference.' });
        return;
      }
    }

    let updatedOrder: Order | undefined;
    updateDatabase((draft) => {
      const target = draft.orders.find((o) => o.id === orderId);
      if (target) {
        const nowIso = new Date().toISOString();
        target.paymentStatus = 'Paid (Paystack)';
        target.paymentReference = reference;
        target.updatedAt = nowIso;
        if (target.status === 'Order Received') {
          target.statusHistory.push({
            status: 'Order Received',
            timestamp: nowIso,
            note: `Paystack payment verified (${reference})`,
          });
        }
        updatedOrder = target;
      }
    });

    res.json({ order: updatedOrder });
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const queryNumber = cleanString(req.params.orderNumber, 40).toUpperCase();
    if (!queryNumber) {
      res.status(400).json({ error: 'Please provide an order number.' });
      return;
    }

    const db = getDatabase();
    const order = db.orders.find((o) => o.orderNumber.toUpperCase() === queryNumber);
    if (!order) {
      res.status(404).json({ error: `No order found matching "${queryNumber}".` });
      return;
    }

    res.json({
      tracking: {
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        customerFirstName: order.customerName.split(' ')[0] || 'Valued Guest',
        fulfillmentType: order.fulfillmentType,
        deliveryLocation: order.deliveryLocation,
        preferredDate: order.preferredDate,
        preferredTime: order.preferredTime,
        items: order.items,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        total: order.total,
        status: order.status,
        adminDecision: order.adminDecision,
        paymentStatus: order.paymentStatus,
        statusHistory: order.statusHistory,
      },
    });
  });

  // --- Admin Auth Endpoints ---

  app.get('/api/admin/auth-status', (req, res) => {
    const db = getDatabase();
    const envPasscode = cleanString(process.env.ADMIN_PASSCODE, 128);
    const configured = Boolean(envPasscode) || Boolean(db.adminCredential);
    const authenticated = verifyBearerToken(req.headers.authorization);
    res.json({
      configured,
      envOverride: Boolean(envPasscode),
      authenticated,
    });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = cleanString(process.env.ADMIN_PASSCODE, 128);
    if (envPasscode) {
      res.status(403).json({ error: 'Admin passcode is already managed via environment configuration.' });
      return;
    }

    const db = getDatabase();
    if (db.adminCredential) {
      res.status(409).json({ error: 'Admin passcode has already been claimed. Please sign in.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const passcode = cleanString(body.passcode, 128);
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Please choose an admin passcode of at least 6 characters.' });
      return;
    }

    const hashed = hashPasscode(passcode);
    updateDatabase((draft) => {
      draft.adminCredential = {
        salt: hashed.salt,
        hash: hashed.hash,
        claimedAt: new Date().toISOString(),
      };
    });

    const token = signToken();
    const now = Date.now();
    activeAdminTokens.set(token, { issuedAt: now, expiresAt: now + 12 * 3600 * 1000 });
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const passcode = cleanString(body.passcode, 128);
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const envPasscode = cleanString(process.env.ADMIN_PASSCODE, 128);
    const db = getDatabase();

    let valid = false;
    if (envPasscode) {
      const a = crypto.createHash('sha256').update(passcode).digest();
      const b = crypto.createHash('sha256').update(envPasscode).digest();
      valid = crypto.timingSafeEqual(a, b);
    } else if (db.adminCredential) {
      valid = verifyPasscodeHash(passcode, db.adminCredential);
    } else {
      res.status(400).json({ error: 'Admin passcode not configured yet.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }

    const token = signToken();
    const now = Date.now();
    activeAdminTokens.set(token, { issuedAt: now, expiresAt: now + 12 * 3600 * 1000 });
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeAdminTokens.delete(authHeader.slice('Bearer '.length).trim());
    }
    res.json({ ok: true });
  });

  // --- Protected Admin Management Endpoints ---

  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const db = getDatabase();
    const sorted = [...db.orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    res.json({ orders: sorted });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const orderId = cleanString(req.params.id, 80);
    const body = req.body as Record<string, unknown>;
    const db = getDatabase();

    if (!db.orders.some((o) => o.id === orderId)) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const decisionInput = body.adminDecision as AdminDecision | undefined;
    const statusInput = body.status as OrderStatus | undefined;
    const paymentInput = body.paymentStatus as PaymentStatus | undefined;
    const note = cleanString(body.note, 200);

    if (decisionInput && !['pending', 'accepted', 'rejected'].includes(decisionInput)) {
      res.status(400).json({ error: 'Invalid admin decision.' });
      return;
    }
    if (statusInput && !ALLOWED_ORDER_STATUSES.includes(statusInput)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    if (paymentInput && !['Pending', 'Paid (Paystack)', 'Confirmed'].includes(paymentInput)) {
      res.status(400).json({ error: 'Invalid payment status.' });
      return;
    }

    let updated: Order | undefined;
    updateDatabase((draft) => {
      const target = draft.orders.find((o) => o.id === orderId);
      if (!target) return;
      const nowIso = new Date().toISOString();

      if (decisionInput) {
        target.adminDecision = decisionInput;
        if (decisionInput === 'accepted' && target.status === 'Order Received') {
          target.status = 'Order Confirmed';
          target.statusHistory.push({
            status: 'Order Confirmed',
            timestamp: nowIso,
            note: note || 'Order accepted by SWEET AND HONEY CATERING kitchen',
          });
        } else if (decisionInput === 'rejected') {
          target.status = 'Rejected';
          target.statusHistory.push({
            status: 'Rejected',
            timestamp: nowIso,
            note: note || 'Order declined by kitchen management',
          });
        }
      }

      if (statusInput && statusInput !== target.status) {
        target.status = statusInput;
        if (statusInput === 'Rejected') {
          target.adminDecision = 'rejected';
        } else if (statusInput !== 'Order Received' && target.adminDecision === 'pending') {
          target.adminDecision = 'accepted';
        }
        target.statusHistory.push({
          status: statusInput,
          timestamp: nowIso,
          note: note || `Status updated to ${statusInput}`,
        });
      }

      if (paymentInput) {
        target.paymentStatus = paymentInput;
      }

      target.updatedAt = nowIso;
      updated = target;
    });

    res.json({ order: updated });
  });

  app.patch('/api/admin/menu/:id', requireAdmin, (req, res) => {
    const itemId = cleanString(req.params.id, 80);
    const body = req.body as Record<string, unknown>;
    const db = getDatabase();

    if (!db.menu.some((m) => m.id === itemId)) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }

    let updatedItem;
    updateDatabase((draft) => {
      const target = draft.menu.find((m) => m.id === itemId);
      if (!target) return;
      if (typeof body.available === 'boolean') {
        target.available = body.available;
      }
      if (typeof body.featured === 'boolean') {
        target.featured = body.featured;
      }
      if (Array.isArray(body.portions)) {
        for (const pUpdate of body.portions) {
          if (pUpdate && typeof pUpdate === 'object') {
            const pObj = pUpdate as Record<string, unknown>;
            const pId = cleanString(pObj.id, 64);
            const price = Number(pObj.price);
            const targetPortion = target.portions.find((p) => p.id === pId);
            if (targetPortion && Number.isFinite(price) && price > 0 && price <= 5000000) {
              targetPortion.price = Math.round(price);
            }
          }
        }
      }
      updatedItem = target;
    });

    res.json({ item: updatedItem });
  });

  app.get('/api/admin/delivery-zones', requireAdmin, (_req, res) => {
    const db = getDatabase();
    res.json({ zones: db.deliveryZones });
  });

  app.patch('/api/admin/delivery-zones/:id', requireAdmin, (req, res) => {
    const zoneId = cleanString(req.params.id, 64);
    const body = req.body as Record<string, unknown>;
    const db = getDatabase();

    if (!db.deliveryZones.some((z) => z.id === zoneId)) {
      res.status(404).json({ error: 'Delivery zone not found.' });
      return;
    }

    let updatedZone;
    updateDatabase((draft) => {
      const target = draft.deliveryZones.find((z) => z.id === zoneId);
      if (!target) return;
      if (typeof body.fee === 'number' && Number.isFinite(body.fee) && body.fee >= 0 && body.fee <= 500000) {
        target.fee = Math.round(body.fee);
      }
      if (typeof body.estimatedWindow === 'string' && body.estimatedWindow.trim().length > 0) {
        target.estimatedWindow = cleanString(body.estimatedWindow, 64);
      }
      if (typeof body.active === 'boolean') {
        target.active = body.active;
      }
      updatedZone = target;
    });

    res.json({ zone: updatedZone });
  });

  app.post('/api/admin/delivery-zones', requireAdmin, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const location = cleanString(body.location, 100);
    const estimatedWindow = cleanString(body.estimatedWindow, 64) || '60 - 90 mins';
    const fee = Number(body.fee);

    if (location.length < 3) {
      res.status(400).json({ error: 'Location name is required.' });
      return;
    }
    if (!Number.isFinite(fee) || fee < 0 || fee > 500000) {
      res.status(400).json({ error: 'Please enter a valid Naira delivery fee.' });
      return;
    }

    const id = location
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40) + `-${crypto.randomInt(10, 99)}`;

    const newZone = {
      id,
      location,
      fee: Math.round(fee),
      estimatedWindow,
      active: true,
    };

    updateDatabase((draft) => {
      draft.deliveryZones.push(newZone);
    });

    res.status(201).json({ zone: newZone });
  });

  // --- Vite Dev Middleware or Production Static Serving ---
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SWEET AND HONEY CATERING server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
