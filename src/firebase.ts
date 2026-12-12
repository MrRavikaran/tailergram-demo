import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, type User, getAuth } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type {
  OrderReview,
  RegisteredProfilesMap,
  RegisteredRoleProfile,
  RegistrationRole,
  SupportTicket,
  TailoringOrder,
} from './types/tailergram';
import {
  deserializeCloudOrder,
  deserializeCloudTicket,
  isBootstrapAdminEmail,
  sanitizeOrderForFirestore,
  sanitizeTicketForFirestore,
} from './utils/cloudSyncHelpers';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function isValidRole(value: unknown): value is RegistrationRole {
  return value === 'customer' || value === 'delivery' || value === 'tailor';
}

export async function fetchUserRoleProfiles(uid: string): Promise<{
  profiles: RegisteredProfilesMap;
  activeRole: RegistrationRole | null;
}> {
  const userPath = `users/${uid}`;
  const profilesPath = `users/${uid}/profiles`;
  const profiles: RegisteredProfilesMap = {};
  let activeRole: RegistrationRole | null = null;

  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (userSnap.exists()) {
      const data = userSnap.data();
      if (isValidRole(data.activeRole)) {
        activeRole = data.activeRole;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  try {
    const profilesQuery = query(collection(db, 'users', uid, 'profiles'), limit(10));
    const snapshot = await getDocs(profilesQuery);
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (!isValidRole(data.role)) return;
      const profile: RegisteredRoleProfile = {
        role: data.role,
        fullName: String(data.fullName ?? ''),
        phone: String(data.phone ?? ''),
        email: String(data.email ?? ''),
        city: String(data.city ?? ''),
        registeredAt:
          data.updatedAt && typeof data.updatedAt.toDate === 'function'
            ? data.updatedAt.toDate().toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : 'Synced',
        address: typeof data.address === 'string' ? data.address : undefined,
        pincode: typeof data.pincode === 'string' ? data.pincode : undefined,
        fitPreference: data.fitPreference,
        zone: typeof data.zone === 'string' ? data.zone : undefined,
        roleType: data.roleType,
        vehicle: typeof data.vehicle === 'string' ? data.vehicle : undefined,
        workMode: data.workMode,
        experienceYears:
          typeof data.experienceYears === 'number' ? data.experienceYears : undefined,
        specialties: Array.isArray(data.specialties)
          ? data.specialties.map((s) => String(s)).slice(0, 10)
          : undefined,
      };
      profiles[data.role] = profile;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, profilesPath);
  }

  return { profiles, activeRole };
}

export async function saveUserRoleProfile(
  user: User,
  profile: RegisteredRoleProfile
): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const profileRef = doc(db, 'users', uid, 'profiles', profile.role);
  const profilePath = `users/${uid}/profiles/${profile.role}`;

  try {
    const [existingUserSnap, existingProfileSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(profileRef),
    ]);

    const batch = writeBatch(db);
    const displayName = (user.displayName || profile.fullName || 'Tailergram User').slice(0, 100);
    const accountEmail = (user.email || profile.email).slice(0, 160);

    if (existingUserSnap.exists()) {
      batch.update(userRef, {
        displayName,
        email: accountEmail,
        activeRole: profile.role,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(userRef, {
        uid,
        displayName,
        email: accountEmail,
        activeRole: profile.role,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const basePayload: Record<string, unknown> = {
      uid,
      role: profile.role,
      fullName: profile.fullName.trim().slice(0, 100),
      phone: profile.phone.trim().slice(0, 20),
      email: profile.email.trim().slice(0, 160),
      city: profile.city.trim().slice(0, 80),
      updatedAt: serverTimestamp(),
    };

    if (profile.role === 'customer') {
      basePayload.address = (profile.address ?? '').trim().slice(0, 260);
      basePayload.pincode = (profile.pincode ?? '').trim().slice(0, 6);
      basePayload.fitPreference = profile.fitPreference ?? 'Tailored';
    } else if (profile.role === 'delivery') {
      basePayload.zone = (profile.zone ?? '').trim().slice(0, 120);
      basePayload.roleType = profile.roleType ?? 'Both Pickup & Delivery';
      basePayload.vehicle = (profile.vehicle ?? '').trim().slice(0, 120);
    } else if (profile.role === 'tailor') {
      basePayload.workMode = profile.workMode ?? 'Workshop';
      basePayload.experienceYears = Math.max(
        0,
        Math.min(70, Math.round(profile.experienceYears ?? 0))
      );
      basePayload.specialties = (profile.specialties ?? ['Bespoke Stitching'])
        .map((s) => s.trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 10);
    }

    if (existingProfileSnap.exists()) {
      const { uid: _omitUid, role: _omitRole, ...updateFields } = basePayload;
      batch.update(profileRef, updateFields);
    } else {
      batch.set(profileRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, profilePath);
  }
}

export async function updateActiveProfileRole(
  user: User,
  activeRole: RegistrationRole
): Promise<void> {
  const uid = user.uid;
  const userRef = doc(db, 'users', uid);
  const userPath = `users/${uid}`;

  try {
    const existingSnap = await getDoc(userRef);
    const batch = writeBatch(db);
    if (existingSnap.exists()) {
      batch.update(userRef, {
        activeRole,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(userRef, {
        uid,
        displayName: (user.displayName || 'Tailergram User').slice(0, 100),
        email: (user.email || 'user@tailergram.in').slice(0, 160),
        activeRole,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

function extractTimestampMs(value: unknown): number {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return 0;
}

export function subscribeToCloudOrders(
  user: User,
  onData: (orders: TailoringOrder[]) => void,
  onError?: (error: Error) => void
): () => void {
  const path = 'orders';
  const canListAll = Boolean(user.emailVerified && isBootstrapAdminEmail(user.email));
  const ordersQuery = canListAll
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('ownerId', '==', user.uid), limit(50));

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const items: { order: TailoringOrder; sortMs: number }[] = [];
      snapshot.forEach((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        const parsed = deserializeCloudOrder({ ...raw, id: raw.id ?? docSnap.id });
        if (parsed) {
          items.push({
            order: parsed,
            sortMs: extractTimestampMs(raw.createdAt) || extractTimestampMs(raw.updatedAt),
          });
        }
      });
      items.sort((a, b) => b.sortMs - a.sortMs);
      onData(items.map((item) => item.order));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export function subscribeToCloudTickets(
  user: User,
  onData: (tickets: SupportTicket[]) => void,
  onError?: (error: Error) => void
): () => void {
  const path = 'supportTickets';
  const canListAll = Boolean(user.emailVerified && isBootstrapAdminEmail(user.email));
  const ticketsQuery = canListAll
    ? query(collection(db, path), limit(50))
    : query(collection(db, path), where('ownerId', '==', user.uid), limit(50));

  return onSnapshot(
    ticketsQuery,
    (snapshot) => {
      const items: { ticket: SupportTicket; sortMs: number }[] = [];
      snapshot.forEach((docSnap) => {
        const raw = docSnap.data() as Record<string, unknown>;
        const parsed = deserializeCloudTicket({ ...raw, id: raw.id ?? docSnap.id });
        if (parsed) {
          items.push({
            ticket: parsed,
            sortMs: extractTimestampMs(raw.createdAt) || extractTimestampMs(raw.updatedAt),
          });
        }
      });
      items.sort((a, b) => b.sortMs - a.sortMs);
      onData(items.map((item) => item.ticket));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    }
  );
}

export async function createCloudOrder(user: User, order: TailoringOrder): Promise<void> {
  const payload = sanitizeOrderForFirestore(order, user.uid);
  const path = `orders/${payload.id}`;
  try {
    await setDoc(doc(db, 'orders', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudOrderAdmin(user: User, order: TailoringOrder): Promise<void> {
  const ownerId = order.ownerId || user.uid;
  const payload = sanitizeOrderForFirestore(order, ownerId);
  const path = `orders/${payload.id}`;
  const orderRef = doc(db, 'orders', payload.id);

  try {
    const existingSnap = await getDoc(orderRef);
    if (existingSnap.exists()) {
      await updateDoc(orderRef, {
        currentStage: payload.currentStage,
        stageHistory: payload.stageHistory,
        pickupPartnerId: payload.pickupPartnerId,
        tailorId: payload.tailorId,
        deliveryPartnerId: payload.deliveryPartnerId,
        paymentStatus: payload.paymentStatus,
        expectedDeliveryDate: payload.expectedDeliveryDate,
        whatsappUpdatesEnabled: payload.whatsappUpdatesEnabled,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(orderRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudOrderWhatsapp(
  orderId: string,
  whatsappUpdatesEnabled: boolean
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      whatsappUpdatesEnabled: Boolean(whatsappUpdatesEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitCloudOrderReview(
  orderId: string,
  review: OrderReview
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      review: {
        tailorRating: Math.max(1, Math.min(5, Math.round(review.tailorRating))),
        deliveryRating: Math.max(1, Math.min(5, Math.round(review.deliveryRating))),
        comment: review.comment.trim().slice(0, 500),
        submittedAt: review.submittedAt.trim().slice(0, 40) || 'Just now',
      },
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudTicket(user: User, ticket: SupportTicket): Promise<void> {
  const payload = sanitizeTicketForFirestore(ticket, user.uid);
  const path = `supportTickets/${payload.id}`;
  try {
    await setDoc(doc(db, 'supportTickets', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveCloudTicket(ticketId: string): Promise<void> {
  const path = `supportTickets/${ticketId}`;
  try {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status: 'Resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

