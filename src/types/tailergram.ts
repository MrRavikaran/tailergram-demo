export type AppView = 'home' | 'book' | 'track' | 'portals' | 'blueprint';

export type PortalRole = 'customer' | 'tailor' | 'delivery' | 'admin';

export type RegistrationRole = 'customer' | 'delivery' | 'tailor';

export interface RegisteredRoleProfile {
  role: RegistrationRole;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  registeredAt: string;
  // Customer fields
  address?: string;
  pincode?: string;
  fitPreference?: FitPreference;
  // Delivery Person fields
  zone?: string;
  roleType?: DeliveryPartnerProfile['roleType'];
  vehicle?: string;
  // Tailor fields
  workMode?: TailorProfile['workMode'];
  experienceYears?: number;
  specialties?: string[];
}

export type RegisteredProfilesMap = Partial<Record<RegistrationRole, RegisteredRoleProfile>>;

export type StitchMode = 'new_clothes' | 'like_old_clothes';

export type FabricSource = 'customer_fabric' | 'tailergram_fabric';

export type PaymentMethod = 'UPI' | 'Cash on Delivery' | 'Debit/Credit Card' | 'Net Banking' | 'Wallet';

export type FitPreference = 'Tailored' | 'Regular' | 'Relaxed';

export type OrderStageId =
  | 'order_placed'
  | 'pickup_assigned'
  | 'cloth_picked_up'
  | 'tailor_assigned'
  | 'stitching'
  | 'quality_check'
  | 'ready_for_delivery'
  | 'out_for_delivery'
  | 'delivered';

export interface OrderStageMeta {
  id: OrderStageId;
  stepNumber: number;
  label: string;
  description: string;
  owner: 'Customer' | 'Admin' | 'Pickup Partner' | 'Tailor' | 'Delivery Partner';
}

export interface StageLogEntry {
  stage: OrderStageId;
  timestamp: string;
  note: string;
}

export type GarmentAudience =
  | 'Men'
  | 'Women'
  | 'Groom & Bridal'
  | 'Kids & Family'
  | 'Readymade & Fit';

export interface GarmentCategory {
  id: string;
  name: string;
  audience: GarmentAudience;
  stitchingPrice: number;
  fabricAddonPrice: number;
  turnaroundDays: number;
  summary: string;
  imageUrl?: string;
  fabricNote?: string;
  defaultDesignStyle?: string;
  availableSizes?: string[];
  isReadymadeStyle?: boolean;
}

export interface SelectedCostumeItem {
  categoryId: string;
  name: string;
  audience: GarmentAudience;
  size: string;
  fabricSource: FabricSource;
  stitchingPrice: number;
  fabricAddonPrice: number;
  designStyle: string;
  imageUrl?: string;
}

export interface Measurements {
  height: string;
  shoulder: string;
  chest: string;
  waist: string;
  hip: string;
  sleeveLength: string;
  shirtLength: string;
  pantLength: string;
  fitPreference: FitPreference;
  additionalNotes: string;
}

export interface SampleUploads {
  oldGarmentPhoto?: string;
  oldGarmentPhotoName?: string;
  designPhoto?: string;
  designPhotoName?: string;
  measurementChart?: string;
  measurementChartName?: string;
  specialInstructions: string;
}

export interface PricingBreakdown {
  stitchingCharge: number;
  fabricCharge: number;
  pickupCharge: number;
  deliveryCharge: number;
  expressCharge: number;
  discountAmount: number;
  totalAmount: number;
  tailorPayout: number;
  platformCommission: number;
  deliveryPayout: number;
}

export interface OrderReview {
  tailorRating: number;
  deliveryRating: number;
  comment: string;
  submittedAt: string;
}

export interface TailoringOrder {
  id: string;
  createdAt: string;
  stitchMode: StitchMode;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupAddress: string;
  city: string;
  pincode: string;
  pickupSlot: string;
  categoryId: string;
  garmentName: string;
  quantity: number;
  fabricSource: FabricSource;
  designStyle: string;
  expectedDeliveryDate: string;
  isExpress: boolean;
  measurements: Measurements;
  sampleUploads: SampleUploads;
  couponCode: string;
  paymentMethod: PaymentMethod;
  paymentStatus: 'Paid' | 'Pending COD' | 'Refunded';
  pricing: PricingBreakdown;
  currentStage: OrderStageId;
  stageHistory: StageLogEntry[];
  pickupPartnerId?: string;
  tailorId?: string;
  deliveryPartnerId?: string;
  pickupOtp: string;
  deliveryOtp: string;
  whatsappUpdatesEnabled: boolean;
  review?: OrderReview;
  ownerId?: string;
  syncedToCloud?: boolean;
}

export interface TailorProfile {
  id: string;
  name: string;
  city: string;
  workMode: 'Home Studio' | 'Workshop' | 'Home & Workshop';
  experienceYears: number;
  specialties: string[];
  rating: number;
  completedOrders: number;
  status: 'Approved' | 'Pending' | 'Rejected';
  phone: string;
}

export interface DeliveryPartnerProfile {
  id: string;
  name: string;
  city: string;
  zone: string;
  roleType: 'Pickup Specialist' | 'Delivery Specialist' | 'Both Pickup & Delivery';
  vehicle: string;
  rating: number;
  completedTrips: number;
  status: 'Approved' | 'Pending' | 'Rejected';
  phone: string;
}

export interface Coupon {
  code: string;
  description: string;
  type: 'flat' | 'percent';
  value: number;
  minOrder: number;
  active: boolean;
}

export interface SupportTicket {
  id: string;
  orderId: string;
  customerName: string;
  type: 'Alteration Request' | 'Pickup Delay' | 'Billing / Refund' | 'General Help';
  message: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
  ownerId?: string;
  syncedToCloud?: boolean;
}

export interface BusinessRequirementsPlan {
  websiteName: string;
  launchScope: 'Single City Pilot' | 'Across Uttar Pradesh' | 'Pan-India Rollout';
  launchCity: string;
  fabricModel: 'Customer Provides Fabric' | 'Tailergram Provides Fabric' | 'Both Options Available';
  tailorModel: 'Home & Workshop Hybrid' | 'All Home-Based Tailors' | 'Centralized Workshop Only';
  deliveryModel: 'Separate Pickup & Delivery Partners' | 'Single Partner Handles Both';
  paymentMethods: PaymentMethod[];
  revenueModel:
    | 'Fixed Commission Per Order'
    | 'Percentage Commission Per Order'
    | 'Delivery Charges & Stitching Margin'
    | 'All Combined Channels';
  platformScope: 'Website First (MVP)' | 'Website + Android App' | 'Website + Android + iOS App';
  designStyle: 'Modern Atelier (Clean & Professional)' | 'Simple & Everyday Friendly' | 'Luxury Bespoke Fashion House';
  commissionPercent: number;
  monthlyOrderTarget: number;
  averageStitchingFee: number;
  customFeaturesNote: string;
}
