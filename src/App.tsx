import { useCallback, useEffect, useState } from 'react';
import { type User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  AuthRegistrationModal,
  type AuthModalMode,
} from './components/AuthRegistrationModal';
import { BlueprintView } from './components/BlueprintView';
import { BookingView } from './components/BookingView';
import { ConciergeChatbot } from './components/ConciergeChatbot';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { PortalsView } from './components/PortalsView';
import { TrackOrderView } from './components/TrackOrderView';
import {
  INITIAL_BUSINESS_PLAN,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_DELIVERY_PARTNERS,
  INITIAL_ORDERS,
  INITIAL_TAILORS,
  INITIAL_TICKETS,
} from './data/seedData';
import {
  auth,
  createCloudOrder,
  createCloudTicket,
  fetchUserRoleProfiles,
  googleProvider,
  resolveCloudTicket,
  saveUserRoleProfile,
  submitCloudOrderReview,
  subscribeToCloudOrders,
  subscribeToCloudTickets,
  updateActiveProfileRole,
  updateCloudOrderAdmin,
  updateCloudOrderWhatsapp,
} from './firebase';
import type {
  AppView,
  BusinessRequirementsPlan,
  DeliveryPartnerProfile,
  FabricSource,
  GarmentCategory,
  OrderReview,
  OrderStageId,
  PaymentMethod,
  PortalRole,
  RegisteredProfilesMap,
  RegisteredRoleProfile,
  RegistrationRole,
  SelectedCostumeItem,
  StitchMode,
  SupportTicket,
  TailoringOrder,
  TailorProfile,
} from './types/tailergram';
import {
  generateUniqueTicketId,
  getUnsyncedCustomOrders,
  getUnsyncedCustomTickets,
  isBootstrapAdminEmail,
  mergeOrdersWithCloud,
  mergeTicketsWithCloud,
} from './utils/cloudSyncHelpers';
import {
  advanceOrderStage,
  formatLiveStageTimestamp,
  formatOrderDateLabel,
  mergeCategoriesWithSeed,
} from './utils/tailergramLogic';

const STORAGE_KEY = 'tailergram_workspace_v1';
const LOCAL_PROFILES_KEY = 'tailergram_registered_profiles_v1';

interface PersistedState {
  orders: TailoringOrder[];
  tailors: TailorProfile[];
  deliveryPartners: DeliveryPartnerProfile[];
  categories: GarmentCategory[];
  tickets: SupportTicket[];
  businessPlan: BusinessRequirementsPlan;
}

interface LocalProfilesState {
  profiles: RegisteredProfilesMap;
  activeRole: RegistrationRole | null;
}

function loadLocalProfiles(): LocalProfilesState {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILES_KEY);
    if (!raw) return { profiles: {}, activeRole: null };
    const parsed = JSON.parse(raw) as Partial<LocalProfilesState>;
    return {
      profiles: parsed.profiles && typeof parsed.profiles === 'object' ? parsed.profiles : {},
      activeRole:
        parsed.activeRole === 'customer' ||
        parsed.activeRole === 'delivery' ||
        parsed.activeRole === 'tailor'
          ? parsed.activeRole
          : null,
    };
  } catch {
    return { profiles: {}, activeRole: null };
  }
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        orders: INITIAL_ORDERS,
        tailors: INITIAL_TAILORS,
        deliveryPartners: INITIAL_DELIVERY_PARTNERS,
        categories: INITIAL_CATEGORIES,
        tickets: INITIAL_TICKETS,
        businessPlan: INITIAL_BUSINESS_PLAN,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      orders: Array.isArray(parsed.orders) && parsed.orders.length > 0 ? parsed.orders : INITIAL_ORDERS,
      tailors: Array.isArray(parsed.tailors) && parsed.tailors.length > 0 ? parsed.tailors : INITIAL_TAILORS,
      deliveryPartners:
        Array.isArray(parsed.deliveryPartners) && parsed.deliveryPartners.length > 0
          ? parsed.deliveryPartners
          : INITIAL_DELIVERY_PARTNERS,
      categories: mergeCategoriesWithSeed(parsed.categories, INITIAL_CATEGORIES),
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : INITIAL_TICKETS,
      businessPlan: parsed.businessPlan ?? INITIAL_BUSINESS_PLAN,
    };
  } catch {
    return {
      orders: INITIAL_ORDERS,
      tailors: INITIAL_TAILORS,
      deliveryPartners: INITIAL_DELIVERY_PARTNERS,
      categories: INITIAL_CATEGORIES,
      tickets: INITIAL_TICKETS,
      businessPlan: INITIAL_BUSINESS_PLAN,
    };
  }
}

function getInitialViewFromUrl(): AppView {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view');
  if (view === 'book' || view === 'track' || view === 'portals' || view === 'blueprint') {
    return view;
  }
  return 'home';
}

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [activeView, setActiveView] = useState<AppView>(() => getInitialViewFromUrl());
  const [activePortalRole, setActivePortalRole] = useState<PortalRole>('customer');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    () => state.orders[0]?.id ?? 'TG1001'
  );
  const [bookingSessionKey, setBookingSessionKey] = useState<number>(0);
  const [bookingPreset, setBookingPreset] = useState<{
    stitchMode?: StitchMode;
    categoryId?: string;
    fabricSource?: FabricSource;
    designStyle?: string;
    selectedCostumes?: SelectedCostumeItem[];
    paymentMethod?: PaymentMethod;
    couponCode?: string;
  }>({});
  const [trackFocusSection, setTrackFocusSection] = useState<'alteration' | null>(null);
  const clearTrackFocusSection = useCallback(() => setTrackFocusSection(null), []);

  // Firebase Auth + Role Profiles state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileState, setProfileState] = useState<LocalProfilesState>(() => loadLocalProfiles());

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [authModalInitialRole, setAuthModalInitialRole] = useState<RegistrationRole>('customer');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [state]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profileState));
    } catch {
      // Ignore storage quota errors in restricted browsers
    }
  }, [profileState]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    let cancelled = false;

    const loadCloudProfiles = async () => {
      try {
        const cloud = await fetchUserRoleProfiles(firebaseUser.uid);
        if (cancelled) return;
        setProfileState((prev) => {
          const mergedProfiles: RegisteredProfilesMap = {
            ...prev.profiles,
            ...cloud.profiles,
          };
          const nextActive =
            cloud.activeRole ??
            prev.activeRole ??
            (mergedProfiles.customer
              ? 'customer'
              : mergedProfiles.delivery
                ? 'delivery'
                : mergedProfiles.tailor
                  ? 'tailor'
                  : null);
          return {
            profiles: mergedProfiles,
            activeRole: nextActive,
          };
        });
      } catch (err) {
        if (!cancelled) {
          setAuthError(
            err instanceof Error
              ? 'Signed in, but could not sync cloud profiles yet.'
              : 'Unable to load cloud profiles.'
          );
        }
      }
    };

    void loadCloudProfiles();
    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser]);

  // Real-time Firestore cloud sync for Orders & Support Tickets
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const unsubscribeOrders = subscribeToCloudOrders(
      firebaseUser,
      (cloudOrders) => {
        setState((prev) => ({
          ...prev,
          orders: mergeOrdersWithCloud(prev.orders, cloudOrders),
        }));
      },
      () => {
        // Structured Firestore error already logged by handleFirestoreError
      }
    );

    const unsubscribeTickets = subscribeToCloudTickets(
      firebaseUser,
      (cloudTickets) => {
        setState((prev) => ({
          ...prev,
          tickets: mergeTicketsWithCloud(prev.tickets, cloudTickets),
        }));
      },
      () => {
        // Structured Firestore error already logged by handleFirestoreError
      }
    );

    return () => {
      unsubscribeOrders();
      unsubscribeTickets();
    };
  }, [authReady, firebaseUser]);

  const navigateTo = (view: AppView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleStartBooking = (options?: {
    stitchMode?: StitchMode;
    categoryId?: string;
    fabricSource?: FabricSource;
    designStyle?: string;
    selectedCostumes?: SelectedCostumeItem[];
    paymentMethod?: PaymentMethod;
    couponCode?: string;
  }) => {
    setBookingPreset(options ?? {});
    setBookingSessionKey((prev) => prev + 1);
    navigateTo('book');
  };

  const handleOpenPortal = (role: PortalRole) => {
    setActivePortalRole(role);
    navigateTo('portals');
  };

  const isVerifiedAdmin = Boolean(
    firebaseUser?.emailVerified && isBootstrapAdminEmail(firebaseUser.email)
  );

  const handleOrderCreated = (newOrder: TailoringOrder) => {
    const orderRecord: TailoringOrder = firebaseUser
      ? { ...newOrder, ownerId: firebaseUser.uid }
      : newOrder;

    setState((prev) => ({
      ...prev,
      orders: [orderRecord, ...prev.orders],
    }));
    setSelectedOrderId(orderRecord.id);
    navigateTo('track');

    if (firebaseUser) {
      void createCloudOrder(firebaseUser, orderRecord)
        .then(() => {
          setState((prev) => ({
            ...prev,
            orders: prev.orders.map((order) =>
              order.id === orderRecord.id
                ? { ...order, ownerId: firebaseUser.uid, syncedToCloud: true }
                : order
            ),
          }));
        })
        .catch(() => {
          // Structured error logged in handleFirestoreError; local copy remains intact
        });
    }
  };

  const handleAdvanceStage = (orderId: string, nextStage: OrderStageId, note: string) => {
    const timestamp = formatLiveStageTimestamp(new Date());
    const targetOrder = state.orders.find((order) => order.id === orderId);
    const updatedOrderForCloud = targetOrder
      ? advanceOrderStage(targetOrder, nextStage, note, timestamp)
      : null;

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId ? advanceOrderStage(order, nextStage, note, timestamp) : order
      ),
    }));

    if (firebaseUser && isVerifiedAdmin && updatedOrderForCloud) {
      void updateCloudOrderAdmin(firebaseUser, updatedOrderForCloud).catch(() => {
        // Structured error logged in handleFirestoreError
      });
    }
  };

  const handleAssignPartners = (
    orderId: string,
    assignments: { pickupPartnerId?: string; tailorId?: string; deliveryPartnerId?: string }
  ) => {
    const applyPartnerAssignments = (
      order: TailoringOrder,
      deliveryPartners: DeliveryPartnerProfile[],
      tailors: TailorProfile[]
    ): TailoringOrder => {
      let updated: TailoringOrder = {
        ...order,
        pickupPartnerId:
          assignments.pickupPartnerId !== undefined
            ? assignments.pickupPartnerId || undefined
            : order.pickupPartnerId,
        tailorId:
          assignments.tailorId !== undefined ? assignments.tailorId || undefined : order.tailorId,
        deliveryPartnerId:
          assignments.deliveryPartnerId !== undefined
            ? assignments.deliveryPartnerId || undefined
            : order.deliveryPartnerId,
      };

      if (assignments.pickupPartnerId && updated.currentStage === 'order_placed') {
        const partner = deliveryPartners.find((d) => d.id === assignments.pickupPartnerId);
        updated = advanceOrderStage(
          updated,
          'pickup_assigned',
          `Assigned pickup partner ${partner?.name ?? assignments.pickupPartnerId}.`,
          formatLiveStageTimestamp(new Date())
        );
      }

      if (assignments.tailorId && updated.currentStage === 'cloth_picked_up') {
        const tailor = tailors.find((t) => t.id === assignments.tailorId);
        updated = advanceOrderStage(
          updated,
          'tailor_assigned',
          `Garment routed to ${tailor?.name ?? assignments.tailorId}.`,
          formatLiveStageTimestamp(new Date())
        );
      }

      return updated;
    };

    const targetOrder = state.orders.find((order) => order.id === orderId);
    const updatedOrderForCloud = targetOrder
      ? applyPartnerAssignments(targetOrder, state.deliveryPartners, state.tailors)
      : null;

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId
          ? applyPartnerAssignments(order, prev.deliveryPartners, prev.tailors)
          : order
      ),
    }));

    if (firebaseUser && isVerifiedAdmin && updatedOrderForCloud) {
      void updateCloudOrderAdmin(firebaseUser, updatedOrderForCloud).catch(() => {
        // Structured error logged in handleFirestoreError
      });
    }
  };

  const handleUpdateTailorStatus = (tailorId: string, status: TailorProfile['status']) => {
    setState((prev) => ({
      ...prev,
      tailors: prev.tailors.map((t) => (t.id === tailorId ? { ...t, status } : t)),
    }));
  };

  const handleRegisterTailor = (
    tailor: Omit<TailorProfile, 'id' | 'rating' | 'completedOrders' | 'status'>
  ) => {
    setState((prev) => {
      const nextId = `TLR-0${prev.tailors.length + 1}`;
      return {
        ...prev,
        tailors: [
          ...prev.tailors,
          {
            ...tailor,
            id: nextId,
            rating: 5.0,
            completedOrders: 0,
            status: 'Pending',
          },
        ],
      };
    });
  };

  const handleUpdateDeliveryStatus = (
    partnerId: string,
    status: DeliveryPartnerProfile['status']
  ) => {
    setState((prev) => ({
      ...prev,
      deliveryPartners: prev.deliveryPartners.map((d) =>
        d.id === partnerId ? { ...d, status } : d
      ),
    }));
  };

  const handleRegisterDeliveryPartner = (
    partner: Omit<DeliveryPartnerProfile, 'id' | 'rating' | 'completedTrips' | 'status'>
  ) => {
    setState((prev) => {
      const nextId = `DLV-0${prev.deliveryPartners.length + 1}`;
      return {
        ...prev,
        deliveryPartners: [
          ...prev.deliveryPartners,
          {
            ...partner,
            id: nextId,
            rating: 5.0,
            completedTrips: 0,
            status: 'Pending',
          },
        ],
      };
    });
  };

  const handleUpdateCategoryPrice = (categoryId: string, newPrice: number) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) =>
        cat.id === categoryId ? { ...cat, stitchingPrice: newPrice } : cat
      ),
    }));
  };

  const handleRefundOrder = (orderId: string) => {
    const targetOrder = state.orders.find((order) => order.id === orderId);
    const refundedOrderForCloud: TailoringOrder | null = targetOrder
      ? { ...targetOrder, paymentStatus: 'Refunded' }
      : null;

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId ? { ...order, paymentStatus: 'Refunded' } : order
      ),
    }));

    if (firebaseUser && isVerifiedAdmin && refundedOrderForCloud) {
      void updateCloudOrderAdmin(firebaseUser, refundedOrderForCloud).catch(() => {
        // Structured error logged in handleFirestoreError
      });
    }
  };

  const handleSubmitReview = (orderId: string, review: OrderReview) => {
    const targetOrder = state.orders.find((order) => order.id === orderId);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId ? { ...order, review } : order
      ),
    }));

    if (firebaseUser && targetOrder?.syncedToCloud) {
      void submitCloudOrderReview(orderId, review).catch(() => {
        // Structured error logged in handleFirestoreError
      });
    }
  };

  const handleCreateTicket = (
    ticket: Omit<SupportTicket, 'id' | 'createdAt' | 'status'>
  ) => {
    const newTicket: SupportTicket = {
      ...ticket,
      id: generateUniqueTicketId(state.tickets.map((t) => t.id)),
      status: 'Open',
      createdAt: formatOrderDateLabel(new Date()),
      ownerId: firebaseUser?.uid,
    };

    setState((prev) => ({
      ...prev,
      tickets: [newTicket, ...prev.tickets],
    }));

    if (firebaseUser) {
      void createCloudTicket(firebaseUser, newTicket)
        .then(() => {
          setState((prev) => ({
            ...prev,
            tickets: prev.tickets.map((t) =>
              t.id === newTicket.id
                ? { ...t, ownerId: firebaseUser.uid, syncedToCloud: true }
                : t
            ),
          }));
        })
        .catch(() => {
          // Structured error logged in handleFirestoreError
        });
    }
  };

  const handleResolveTicket = (ticketId: string) => {
    const targetTicket = state.tickets.find((t) => t.id === ticketId);
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) =>
        t.id === ticketId ? { ...t, status: 'Resolved' } : t
      ),
    }));

    if (firebaseUser && isVerifiedAdmin && targetTicket?.syncedToCloud) {
      void resolveCloudTicket(ticketId).catch(() => {
        // Structured error logged in handleFirestoreError
      });
    }
  };

  const handleToggleWhatsapp = (orderId: string) => {
    const targetOrder = state.orders.find((order) => order.id === orderId);
    const nextValue = targetOrder ? !targetOrder.whatsappUpdatesEnabled : true;

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((order) =>
        order.id === orderId
          ? { ...order, whatsappUpdatesEnabled: nextValue }
          : order
      ),
    }));

    if (firebaseUser && targetOrder?.syncedToCloud) {
      void updateCloudOrderWhatsapp(orderId, nextValue).catch(() => {
        // Structured error logged in handleFirestoreError
      });
    }
  };

  const handleUpdateBusinessPlan = (nextPlan: BusinessRequirementsPlan) => {
    setState((prev) => ({
      ...prev,
      businessPlan: nextPlan,
    }));
  };

  const handleUpdateCommissionPercent = (commissionPercent: number) => {
    setState((prev) => ({
      ...prev,
      businessPlan: {
        ...prev.businessPlan,
        commissionPercent,
      },
    }));
  };

  const handleTrackSpecificOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setTrackFocusSection(null);
    navigateTo('track');
  };

  const handleOpenAlterationDesk = (orderId: string) => {
    setSelectedOrderId(orderId);
    setTrackFocusSection('alteration');
    navigateTo('track');
  };

  const handleOpenLoginModal = () => {
    setAuthError(null);
    setAuthModalMode('login');
    setAuthModalOpen(true);
  };

  const handleOpenRegisterModal = (role?: RegistrationRole) => {
    setAuthError(null);
    setAuthModalMode('register');
    setAuthModalInitialRole(role ?? 'customer');
    setAuthModalOpen(true);
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const signedInUser = cred.user;
      // Sync any locally drafted profiles, custom orders, and tickets up to Firestore
      const localList = Object.values(profileState.profiles).filter(
        (p): p is RegisteredRoleProfile => Boolean(p)
      );
      for (const localProf of localList) {
        await saveUserRoleProfile(signedInUser, localProf);
      }

      const unsyncedOrders = getUnsyncedCustomOrders(state.orders);
      for (const localOrder of unsyncedOrders) {
        try {
          await createCloudOrder(signedInUser, localOrder);
        } catch {
          // Continue syncing remaining records if one fails
        }
      }

      const unsyncedTickets = getUnsyncedCustomTickets(state.tickets);
      for (const localTicket of unsyncedTickets) {
        try {
          await createCloudTicket(signedInUser, localTicket);
        } catch {
          // Continue syncing remaining records if one fails
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Google sign-in could not complete. Please allow popups and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogout = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSubmitRoleProfile = async (profile: RegisteredRoleProfile) => {
    if (firebaseUser) {
      await saveUserRoleProfile(firebaseUser, profile);
    }

    setProfileState((prev) => ({
      profiles: {
        ...prev.profiles,
        [profile.role]: profile,
      },
      activeRole: profile.role,
    }));

    // Also reflect new Tailor or Delivery Partner registrations inside the live Portals lists
    if (profile.role === 'tailor') {
      setState((prev) => {
        const exists = prev.tailors.some(
          (t) => t.name.toLowerCase() === profile.fullName.toLowerCase()
        );
        if (exists) return prev;
        const nextId = `TLR-0${prev.tailors.length + 1}`;
        return {
          ...prev,
          tailors: [
            ...prev.tailors,
            {
              id: nextId,
              name: profile.fullName,
              city: profile.city,
              workMode: profile.workMode ?? 'Home Studio',
              experienceYears: profile.experienceYears ?? 0,
              specialties: profile.specialties ?? ['Bespoke Stitching'],
              rating: 5.0,
              completedOrders: 0,
              status: 'Pending',
              phone: profile.phone,
            },
          ],
        };
      });
    } else if (profile.role === 'delivery') {
      setState((prev) => {
        const exists = prev.deliveryPartners.some(
          (d) => d.name.toLowerCase() === profile.fullName.toLowerCase()
        );
        if (exists) return prev;
        const nextId = `DLV-0${prev.deliveryPartners.length + 1}`;
        return {
          ...prev,
          deliveryPartners: [
            ...prev.deliveryPartners,
            {
              id: nextId,
              name: profile.fullName,
              city: profile.city,
              zone: profile.zone ?? profile.city,
              roleType: profile.roleType ?? 'Both Pickup & Delivery',
              vehicle: profile.vehicle ?? 'Two-Wheeler',
              rating: 5.0,
              completedTrips: 0,
              status: 'Pending',
              phone: profile.phone,
            },
          ],
        };
      });
    }
  };

  const handleSelectRegisteredProfile = (role: RegistrationRole) => {
    setProfileState((prev) => ({
      ...prev,
      activeRole: role,
    }));
    if (firebaseUser) {
      void updateActiveProfileRole(firebaseUser, role).catch(() => {
        // Non-blocking preference sync
      });
    }
    setActivePortalRole(role);
    navigateTo('portals');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#171614]">
      <Header
        activeView={activeView}
        onNavigate={navigateTo}
        onStartBooking={() => handleStartBooking()}
        authUser={
          firebaseUser
            ? {
                uid: firebaseUser.uid,
                displayName: firebaseUser.displayName,
                email: firebaseUser.email,
              }
            : null
        }
        profiles={profileState.profiles}
        activeRole={profileState.activeRole}
        onOpenLogin={handleOpenLoginModal}
        onOpenRegister={handleOpenRegisterModal}
        onSelectProfile={handleSelectRegisteredProfile}
        onSignOut={() => void handleGoogleLogout()}
      />

      <AuthRegistrationModal
        isOpen={authModalOpen}
        mode={authModalMode}
        initialRole={authModalInitialRole}
        authUser={
          firebaseUser
            ? {
                uid: firebaseUser.uid,
                displayName: firebaseUser.displayName,
                email: firebaseUser.email,
              }
            : null
        }
        authBusy={authBusy}
        authError={authError}
        profiles={profileState.profiles}
        activeRole={profileState.activeRole}
        onClose={() => setAuthModalOpen(false)}
        onChangeMode={setAuthModalMode}
        onGoogleLogin={handleGoogleLogin}
        onGoogleLogout={handleGoogleLogout}
        onSubmitProfile={handleSubmitRoleProfile}
        onSelectRegisteredProfile={handleSelectRegisteredProfile}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            categories={state.categories}
            orders={state.orders}
            coupons={INITIAL_COUPONS}
            featuredOrder={state.orders[0]}
            onStartBooking={handleStartBooking}
            onNavigate={navigateTo}
            onTrackOrder={handleTrackSpecificOrder}
            onOpenAlterationDesk={handleOpenAlterationDesk}
            onCreateTicket={handleCreateTicket}
            onOpenPortal={handleOpenPortal}
          />
        )}

        {activeView === 'book' && (
          <BookingView
            key={bookingSessionKey}
            categories={state.categories}
            coupons={INITIAL_COUPONS}
            existingOrders={state.orders}
            commissionPercent={state.businessPlan.commissionPercent}
            savedCustomerProfile={profileState.profiles.customer ?? null}
            authUser={
              firebaseUser
                ? {
                    displayName: firebaseUser.displayName,
                    email: firebaseUser.email,
                  }
                : null
            }
            initialStitchMode={bookingPreset.stitchMode}
            initialCategoryId={bookingPreset.categoryId}
            initialFabricSource={bookingPreset.fabricSource}
            initialDesignStyle={bookingPreset.designStyle}
            initialSelectedCostumes={bookingPreset.selectedCostumes}
            initialPaymentMethod={bookingPreset.paymentMethod}
            initialCouponCode={bookingPreset.couponCode}
            onOrderCreated={handleOrderCreated}
            onCancel={() => navigateTo('home')}
          />
        )}

        {activeView === 'track' && (
          <TrackOrderView
            orders={state.orders}
            selectedOrderId={selectedOrderId}
            onSelectOrder={setSelectedOrderId}
            tailors={state.tailors}
            deliveryPartners={state.deliveryPartners}
            tickets={state.tickets}
            focusSection={trackFocusSection}
            onClearFocusSection={clearTrackFocusSection}
            onSubmitReview={handleSubmitReview}
            onCreateTicket={handleCreateTicket}
            onToggleWhatsapp={handleToggleWhatsapp}
            isSignedIn={Boolean(firebaseUser)}
            onOpenLogin={handleOpenLoginModal}
          />
        )}

        {activeView === 'portals' && (
          <PortalsView
            activeRole={activePortalRole}
            onSelectRole={setActivePortalRole}
            orders={state.orders}
            tailors={state.tailors}
            deliveryPartners={state.deliveryPartners}
            categories={state.categories}
            tickets={state.tickets}
            commissionPercent={state.businessPlan.commissionPercent}
            onUpdateCommissionPercent={handleUpdateCommissionPercent}
            onAdvanceStage={handleAdvanceStage}
            onAssignPartners={handleAssignPartners}
            onUpdateTailorStatus={handleUpdateTailorStatus}
            onRegisterTailor={handleRegisterTailor}
            onUpdateDeliveryStatus={handleUpdateDeliveryStatus}
            onRegisterDeliveryPartner={handleRegisterDeliveryPartner}
            onUpdateCategoryPrice={handleUpdateCategoryPrice}
            onRefundOrder={handleRefundOrder}
            onResolveTicket={handleResolveTicket}
            onTrackOrder={handleTrackSpecificOrder}
            onBookNewOrder={() => handleStartBooking()}
          />
        )}

        {activeView === 'blueprint' && (
          <BlueprintView
            plan={state.businessPlan}
            onUpdatePlan={handleUpdateBusinessPlan}
          />
        )}
      </main>

      <Footer onNavigate={navigateTo} onOpenPortal={handleOpenPortal} />

      <ConciergeChatbot
        orders={state.orders}
        categories={state.categories}
        activeRole={profileState.activeRole}
      />
    </div>
  );
}
