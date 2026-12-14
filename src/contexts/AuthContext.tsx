import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import type { Order, OrderItem, OrderStatus, AdminDecision, PaymentStatus, FulfillmentType } from '../types';

export interface UserProfileData {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: 'customer' | 'admin';
}

export interface UserPrivateInfoData {
  uid: string;
  email: string;
  phone: string;
  defaultAddress: string;
  preferredZoneId: string;
}

export interface FirestoreOrderSummary {
  id: string;
  userId: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  fulfillmentType: FulfillmentType;
  deliveryZoneId: string;
  deliveryLocation: string;
  deliveryAddress: string;
  preferredDate: string;
  preferredTime: string;
  instructions?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: OrderStatus;
  adminDecision: AdminDecision;
  paymentStatus: PaymentStatus;
  paymentReference: string;
  createdAtIso: string;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  profile: UserProfileData | null;
  privateInfo: UserPrivateInfoData | null;
  userOrders: FirestoreOrderSummary[];
  isBootstrappedAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  saveDeliveryPreferences: (prefs: {
    phone: string;
    defaultAddress: string;
    preferredZoneId: string;
  }) => Promise<void>;
  syncOrderToFirestore: (order: Order) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BOOTSTRAPPED_ADMIN_EMAIL = 'segebobo2002@gmail.com';

function sanitizeStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfoData | null>(null);
  const [userOrders, setUserOrders] = useState<FirestoreOrderSummary[]>([]);

  const ensureUserDocuments = useCallback(async (firebaseUser: User) => {
    const uid = sanitizeStr(firebaseUser.uid, 128);
    if (!uid || !firebaseUser.emailVerified) return;

    const userDocPath = `users/${uid}`;
    const privateDocPath = `users/${uid}/private/info`;
    const userRef = doc(db, 'users', uid);
    const privateRef = doc(db, 'users', uid, 'private', 'info');

    try {
      const existingProfile = await getDoc(userRef);
      const displayName = sanitizeStr(firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Guest', 120);
      const photoURL = sanitizeStr(firebaseUser.photoURL || '', 500);
      const isAdminEmail =
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL &&
        firebaseUser.emailVerified;

      if (!existingProfile.exists()) {
        const profilePayload: Record<string, unknown> = {
          uid,
          displayName,
          role: isAdminEmail ? 'admin' : 'customer',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (photoURL) {
          profilePayload.photoURL = photoURL;
        }
        await setDoc(userRef, profilePayload);
        setProfile({
          uid,
          displayName,
          photoURL: photoURL || undefined,
          role: isAdminEmail ? 'admin' : 'customer',
        });
      } else {
        const data = existingProfile.data();
        setProfile({
          uid: data.uid,
          displayName: data.displayName,
          photoURL: data.photoURL,
          role: data.role === 'admin' ? 'admin' : 'customer',
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userDocPath);
    }

    try {
      const existingPrivate = await getDoc(privateRef);
      const email = sanitizeStr(firebaseUser.email || '', 160).toLowerCase();

      if (!existingPrivate.exists()) {
        await setDoc(privateRef, {
          uid,
          email,
          phone: '',
          defaultAddress: '',
          preferredZoneId: '',
          updatedAt: serverTimestamp(),
        });
        setPrivateInfo({
          uid,
          email,
          phone: '',
          defaultAddress: '',
          preferredZoneId: '',
        });
      } else {
        const pData = existingPrivate.data();
        setPrivateInfo({
          uid: pData.uid,
          email: pData.email || email,
          phone: pData.phone || '',
          defaultAddress: pData.defaultAddress || '',
          preferredZoneId: pData.preferredZoneId || '',
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, privateDocPath);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void ensureUserDocuments(firebaseUser).catch((err) => {
          setAuthError(err instanceof Error ? err.message : 'Unable to load account profile.');
        });
      } else {
        setProfile(null);
        setPrivateInfo(null);
        setUserOrders([]);
      }
    });
    return () => unsubscribe();
  }, [ensureUserDocuments]);

  // Attach real-time orders listener ONLY when authReady and user is authenticated
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setUserOrders([]);
      return;
    }

    const ordersQuery = query(collection(db, 'orders'), where('userId', '==', user.uid));
    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const loaded: FirestoreOrderSummary[] = snapshot.docs.map((d) => {
          const data = d.data();
          const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
          return {
            id: d.id,
            userId: data.userId,
            orderNumber: data.orderNumber,
            customerName: data.customerName,
            phone: data.phone,
            email: data.email,
            fulfillmentType: data.fulfillmentType,
            deliveryZoneId: data.deliveryZoneId,
            deliveryLocation: data.deliveryLocation,
            deliveryAddress: data.deliveryAddress,
            preferredDate: data.preferredDate,
            preferredTime: data.preferredTime,
            instructions: data.instructions,
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal || 0),
            deliveryFee: Number(data.deliveryFee || 0),
            total: Number(data.total || 0),
            status: data.status,
            adminDecision: data.adminDecision,
            paymentStatus: data.paymentStatus,
            paymentReference: data.paymentReference || '',
            createdAtIso: createdTs,
          };
        });
        loaded.sort((a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime());
        setUserOrders(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
      },
    );

    return () => unsubscribe();
  }, [authReady, user]);

  const signInWithGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to connect with Google.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Google popup was closed before completing.');
      } else {
        setAuthError(msg);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const saveDeliveryPreferences = async (prefs: {
    phone: string;
    defaultAddress: string;
    preferredZoneId: string;
  }) => {
    if (!user) return;
    const uid = sanitizeStr(user.uid, 128);
    const privatePath = `users/${uid}/private/info`;
    const cleanPhone = sanitizeStr(prefs.phone, 40);
    const cleanAddress = sanitizeStr(prefs.defaultAddress, 300);
    const cleanZone = sanitizeStr(prefs.preferredZoneId, 64);

    try {
      await updateDoc(doc(db, 'users', uid, 'private', 'info'), {
        email: sanitizeStr(user.email || '', 160).toLowerCase(),
        phone: cleanPhone,
        defaultAddress: cleanAddress,
        preferredZoneId: cleanZone,
        updatedAt: serverTimestamp(),
      });
      setPrivateInfo((prev) =>
        prev
          ? {
              ...prev,
              phone: cleanPhone,
              defaultAddress: cleanAddress,
              preferredZoneId: cleanZone,
            }
          : null,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, privatePath);
    }
  };

  const syncOrderToFirestore = async (order: Order) => {
    if (!user || !user.emailVerified) return;
    const uid = sanitizeStr(user.uid, 128);
    const safeOrderId = sanitizeStr(order.id, 128).replace(/[^a-zA-Z0-9_-]/g, '-');
    const orderPath = `orders/${safeOrderId}`;

    // Strict adherence to firebase-blueprint.json & firestore.rules OrderRecord fields
    const orderPayload: Record<string, unknown> = {
      userId: uid,
      orderNumber: sanitizeStr(order.orderNumber, 40),
      customerName: sanitizeStr(order.customerName, 120),
      phone: sanitizeStr(order.phone, 40),
      email: sanitizeStr(order.email, 160).toLowerCase(),
      fulfillmentType: order.fulfillmentType === 'pickup' ? 'pickup' : 'delivery',
      deliveryZoneId: sanitizeStr(order.deliveryZoneId, 64),
      deliveryLocation: sanitizeStr(order.deliveryLocation, 120),
      deliveryAddress: sanitizeStr(order.deliveryAddress, 300),
      preferredDate: sanitizeStr(order.preferredDate, 32),
      preferredTime: sanitizeStr(order.preferredTime, 64),
      items: order.items.slice(0, 40).map((item) => ({
        menuItemId: sanitizeStr(item.menuItemId, 80),
        name: sanitizeStr(item.name, 160),
        imageUrl: sanitizeStr(item.imageUrl, 500),
        portionId: sanitizeStr(item.portionId, 80),
        portionLabel: sanitizeStr(item.portionLabel, 120),
        unitPrice: Number(item.unitPrice),
        quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
      })),
      subtotal: Number(order.subtotal),
      deliveryFee: Number(order.deliveryFee),
      total: Number(order.total),
      status: 'Order Received',
      adminDecision: 'pending',
      paymentStatus: order.paymentStatus,
      paymentReference: sanitizeStr(order.paymentReference, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const cleanInstructions = sanitizeStr(order.instructions, 500);
    if (cleanInstructions) {
      orderPayload.instructions = cleanInstructions;
    }

    try {
      await setDoc(doc(db, 'orders', safeOrderId), orderPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, orderPath);
    }
  };

  const isBootstrappedAdmin = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL,
  );

  return (
    <AuthContext.Provider
      value={{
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
        syncOrderToFirestore,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
