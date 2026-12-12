export type MeasurementGuideTab = 'mens_top' | 'womens_top' | 'bottoms';
export type MeasurementUnit = 'in' | 'cm';

export interface MeasurementPoint {
  id: string;
  code: string;
  label: string;
  shortLabel: string;
  minInches: number;
  maxInches: number;
  howToMeasure: string;
  tailorTip: string;
  /** Coordinates inside the 280x360 SVG drafting canvas */
  hotspotX: number;
  hotspotY: number;
  lineStart: { x: number; y: number };
  lineEnd: { x: number; y: number };
}

export interface SizeChartRow {
  size: string;
  primaryInches: number;
  secondaryInches: number;
  tertiaryInches: number;
}

export interface MeasurementGuideCategory {
  id: MeasurementGuideTab;
  label: string;
  subtitle: string;
  primaryColLabel: string;
  secondaryColLabel: string;
  tertiaryColLabel: string;
  points: MeasurementPoint[];
  sizeChart: SizeChartRow[];
}

export const MEASUREMENT_GUIDE_CATEGORIES: MeasurementGuideCategory[] = [
  {
    id: 'mens_top',
    label: "Men's Shirt & Kurta",
    subtitle: 'Dress shirts, Pathani kurtas, Nehru jackets, and sherwanis',
    primaryColLabel: 'Chest',
    secondaryColLabel: 'Shoulder',
    tertiaryColLabel: 'Length',
    points: [
      {
        id: 'shoulder',
        code: '01',
        label: 'Shoulder Width',
        shortLabel: 'Shoulder',
        minInches: 16.5,
        maxInches: 20.5,
        howToMeasure:
          'Stand relaxed and measure straight across the upper back from the outer edge of the left shoulder bone to the outer edge of the right shoulder bone.',
        tailorTip:
          'Avoid curving down the upper arm; the seam should sit right where the shoulder slope begins.',
        hotspotX: 140,
        hotspotY: 78,
        lineStart: { x: 74, y: 78 },
        lineEnd: { x: 206, y: 78 },
      },
      {
        id: 'chest',
        code: '02',
        label: 'Chest Circumference',
        shortLabel: 'Chest',
        minInches: 36,
        maxInches: 46,
        howToMeasure:
          'Wrap a flexible measuring tape horizontally around the fullest part of your chest, passing smoothly under your arms while breathing normally.',
        tailorTip:
          'Slip two fingers comfortably behind the tape — never puff out your chest or pull the tape tight.',
        hotspotX: 140,
        hotspotY: 132,
        lineStart: { x: 86, y: 132 },
        lineEnd: { x: 194, y: 132 },
      },
      {
        id: 'waist',
        code: '03',
        label: 'Mid-Section / Waist',
        shortLabel: 'Waist',
        minInches: 30,
        maxInches: 42,
        howToMeasure:
          'Measure around the natural waist just above the navel where a tailored shirt tapers naturally.',
        tailorTip:
          'For Pathani or festive kurtas, our master tailor adds 2.5 to 3 inches of movement ease automatically.',
        hotspotX: 140,
        hotspotY: 192,
        lineStart: { x: 92, y: 192 },
        lineEnd: { x: 188, y: 192 },
      },
      {
        id: 'sleeve',
        code: '04',
        label: 'Sleeve Length',
        shortLabel: 'Sleeve',
        minInches: 23,
        maxInches: 26.5,
        howToMeasure:
          'Keep your arm slightly bent at the elbow and measure from the shoulder seam tip down along the outside of the arm to your wrist bone.',
        tailorTip:
          'Mention in notes if you wear a wide watch so we add 0.5 inch cuff ease on your watch wrist.',
        hotspotX: 222,
        hotspotY: 162,
        lineStart: { x: 206, y: 82 },
        lineEnd: { x: 236, y: 242 },
      },
      {
        id: 'length',
        code: '05',
        label: 'Shirt / Kurta Length',
        shortLabel: 'Length',
        minInches: 28,
        maxInches: 42,
        howToMeasure:
          'Measure vertically from the highest point of the shoulder next to the collar straight down to your desired hem level.',
        tailorTip:
          'Formal tucked shirts usually end mid-seat (29–31 in); classic straight kurtas sit just above the knee (38–42 in).',
        hotspotX: 112,
        hotspotY: 258,
        lineStart: { x: 112, y: 66 },
        lineEnd: { x: 112, y: 296 },
      },
    ],
    sizeChart: [
      { size: 'S (38)', primaryInches: 38, secondaryInches: 17, tertiaryInches: 28.5 },
      { size: 'M (40)', primaryInches: 40, secondaryInches: 17.5, tertiaryInches: 29.5 },
      { size: 'L (42)', primaryInches: 42, secondaryInches: 18.5, tertiaryInches: 30.5 },
      { size: 'XL (44)', primaryInches: 44, secondaryInches: 19.5, tertiaryInches: 31 },
      { size: 'XXL (46)', primaryInches: 46, secondaryInches: 20.5, tertiaryInches: 31.5 },
    ],
  },
  {
    id: 'womens_top',
    label: "Women's Blouse & Suit",
    subtitle: 'Designer saree blouses, Chanderi suits, Anarkalis, and bridal cholis',
    primaryColLabel: 'Bust',
    secondaryColLabel: 'Waist',
    tertiaryColLabel: 'Shoulder',
    points: [
      {
        id: 'shoulder',
        code: '01',
        label: 'Shoulder Span',
        shortLabel: 'Shoulder',
        minInches: 13.5,
        maxInches: 16.5,
        howToMeasure:
          'Measure across the upper back from one shoulder joint edge to the other while standing naturally with relaxed shoulders.',
        tailorTip:
          'For deep back-neck blouses, we subtly adjust shoulder width inward by 0.5–1 inch so straps never slip.',
        hotspotX: 140,
        hotspotY: 78,
        lineStart: { x: 84, y: 78 },
        lineEnd: { x: 196, y: 78 },
      },
      {
        id: 'bust',
        code: '02',
        label: 'Full Bust & Apex',
        shortLabel: 'Bust',
        minInches: 32,
        maxInches: 44,
        howToMeasure:
          'Measure horizontally around the fullest part of the bust while wearing the innerwear you plan to pair with the blouse or kameez.',
        tailorTip:
          'Keep the tape level across the back — angled tape adds unwanted looseness around the armhole.',
        hotspotX: 140,
        hotspotY: 136,
        lineStart: { x: 92, y: 136 },
        lineEnd: { x: 188, y: 136 },
      },
      {
        id: 'underbust',
        code: '03',
        label: 'Blouse Hem / Waist',
        shortLabel: 'Waist',
        minInches: 26,
        maxInches: 38,
        howToMeasure:
          'For saree blouses, measure snugly around the ribcage where the blouse hem ends; for salwar kameez, measure at the narrowest natural waist.',
        tailorTip:
          'We always leave a generous 2-inch internal margin seam inside blouses for effortless future adjustments.',
        hotspotX: 140,
        hotspotY: 194,
        lineStart: { x: 100, y: 194 },
        lineEnd: { x: 180, y: 194 },
      },
      {
        id: 'sleeve',
        code: '04',
        label: 'Sleeve & Armhole',
        shortLabel: 'Sleeve',
        minInches: 5,
        maxInches: 22,
        howToMeasure:
          'Measure from the shoulder tip down to your preferred sleeve ending — cap (5 in), elbow (10–11 in), three-quarter (16–17 in), or full (21–22 in).',
        tailorTip:
          'Also note bicep circumference if choosing fitted elbow-length brocade or silk sleeves.',
        hotspotX: 214,
        hotspotY: 136,
        lineStart: { x: 196, y: 84 },
        lineEnd: { x: 222, y: 184 },
      },
      {
        id: 'length',
        code: '05',
        label: 'Blouse / Kameez Length',
        shortLabel: 'Length',
        minInches: 14,
        maxInches: 44,
        howToMeasure:
          'Measure straight down from the shoulder-neck junction over the bust to your desired blouse hem (14–16 in) or kameez hem (38–44 in).',
        tailorTip:
          'Prefer zero guesswork? Hand over your best-fitting existing blouse during doorstep pickup.',
        hotspotX: 112,
        hotspotY: 256,
        lineStart: { x: 112, y: 70 },
        lineEnd: { x: 112, y: 294 },
      },
    ],
    sizeChart: [
      { size: 'XS (32)', primaryInches: 32, secondaryInches: 26, tertiaryInches: 13.5 },
      { size: 'S (34)', primaryInches: 34, secondaryInches: 28, tertiaryInches: 14 },
      { size: 'M (36)', primaryInches: 36, secondaryInches: 30, tertiaryInches: 14.5 },
      { size: 'L (38)', primaryInches: 38, secondaryInches: 32, tertiaryInches: 15 },
      { size: 'XL (40)', primaryInches: 40, secondaryInches: 34, tertiaryInches: 15.5 },
    ],
  },
  {
    id: 'bottoms',
    label: 'Trousers & Bottoms',
    subtitle: 'Formal pleated trousers, chinos, palazzos, and churidar pyjamas',
    primaryColLabel: 'Waist',
    secondaryColLabel: 'Hip / Seat',
    tertiaryColLabel: 'Outseam',
    points: [
      {
        id: 'waist',
        code: '01',
        label: 'Trouser Waistband',
        shortLabel: 'Waist',
        minInches: 28,
        maxInches: 42,
        howToMeasure:
          'Measure horizontally where you comfortably wear your trouser waistband — usually 1 inch below the navel for mid-rise tailored pants.',
        tailorTip:
          'Avoid measuring over thick belts or heavy denim; keep the tape snug with one finger of comfort room.',
        hotspotX: 140,
        hotspotY: 78,
        lineStart: { x: 92, y: 78 },
        lineEnd: { x: 188, y: 78 },
      },
      {
        id: 'hip',
        code: '02',
        label: 'Hip / Seat Circumference',
        shortLabel: 'Hip / Seat',
        minInches: 35,
        maxInches: 48,
        howToMeasure:
          'Stand with feet together, empty your pockets, and measure around the fullest part of your hips and seat.',
        tailorTip:
          'Accurate seat measurement prevents pulling across front pleats when you sit down.',
        hotspotX: 140,
        hotspotY: 132,
        lineStart: { x: 84, y: 132 },
        lineEnd: { x: 196, y: 132 },
      },
      {
        id: 'thigh',
        code: '03',
        label: 'Upper Thigh Ease',
        shortLabel: 'Thigh',
        minInches: 20,
        maxInches: 28,
        howToMeasure:
          'Measure around the fullest part of one upper thigh, roughly 1.5 inches below the crotch seam.',
        tailorTip:
          'Choose "Tailored" for a crisp tapered fall or "Relaxed" for extra drape in humid summers.',
        hotspotX: 112,
        hotspotY: 188,
        lineStart: { x: 88, y: 188 },
        lineEnd: { x: 136, y: 188 },
      },
      {
        id: 'outseam',
        code: '04',
        label: 'Full Outseam Length',
        shortLabel: 'Outseam',
        minInches: 37,
        maxInches: 44,
        howToMeasure:
          'Measure straight down the outer side of the leg from the top edge of the waistband to where you want the trouser hem to touch your shoe.',
        tailorTip:
          'For formal leather shoes, stop at the top of the heel for a clean half-break; for loafers, stop at the ankle bone.',
        hotspotX: 202,
        hotspotY: 224,
        lineStart: { x: 202, y: 78 },
        lineEnd: { x: 202, y: 314 },
      },
      {
        id: 'ankle',
        code: '05',
        label: 'Bottom Hem Opening',
        shortLabel: 'Hem Width',
        minInches: 13,
        maxInches: 20,
        howToMeasure:
          'Decide the circumference around the ankle opening: 14–15 in for slim tailored trousers, 16–17 in for classic formal drape, or 18+ in for palazzos.',
        tailorTip:
          'Write "No-break cropped" or "Classic cuff" in fitting notes and our master cutter will finish the hem accordingly.',
        hotspotX: 168,
        hotspotY: 312,
        lineStart: { x: 148, y: 312 },
        lineEnd: { x: 188, y: 312 },
      },
    ],
    sizeChart: [
      { size: '30 (S)', primaryInches: 30, secondaryInches: 37, tertiaryInches: 39.5 },
      { size: '32 (M)', primaryInches: 32, secondaryInches: 39, tertiaryInches: 40.5 },
      { size: '34 (L)', primaryInches: 34, secondaryInches: 41, tertiaryInches: 41 },
      { size: '36 (XL)', primaryInches: 36, secondaryInches: 43, tertiaryInches: 41.5 },
      { size: '38 (XXL)', primaryInches: 38, secondaryInches: 45, tertiaryInches: 42 },
    ],
  },
];

export type FaqCategory =
  | 'Pickup & Delivery'
  | 'Measurements & Fit'
  | 'Fabric & Pricing'
  | 'Alterations & Payment';

export type FaqCategoryFilter = 'All' | FaqCategory;

export const FAQ_CATEGORY_TABS: FaqCategoryFilter[] = [
  'All',
  'Pickup & Delivery',
  'Measurements & Fit',
  'Fabric & Pricing',
  'Alterations & Payment',
];

export interface FaqItem {
  id: string;
  category: FaqCategory;
  question: string;
  answer: string;
  highlightNote: string;
}

export const TAILERGRAM_FAQS: FaqItem[] = [
  {
    id: 'faq-areas',
    category: 'Pickup & Delivery',
    question: 'Which areas do you cover for doorstep fabric pickup and delivery?',
    answer:
      'Our primary atelier operates from D-189, Gali No. 3, Rahul Vihar-I, Ghaziabad (201009), with daily OTP-verified doorstep pickup and delivery across Ghaziabad (Indirapuram, Vaishali, Crossings Republik, Raj Nagar, Rahul Vihar), Noida, Greater Noida, and East/Central Delhi NCR.',
    highlightNote: 'Flat ₹45 pickup + ₹45 delivery — even for multi-costume family orders.',
  },
  {
    id: 'faq-old-garment',
    category: 'Measurements & Fit',
    question: 'What if I do not know my body measurements or do not have a measuring tape?',
    answer:
      'Choose "Stitch Like Old Clothes" while booking. Simply hand over any favorite shirt, blouse, trouser, or kurta that fits you comfortably during doorstep pickup. Our master tailor measures every seam precisely, tags your sample separately, and returns it untouched alongside your new outfit.',
    highlightNote: 'Zero measuring tape needed — your original sample is insured and returned safely.',
  },
  {
    id: 'faq-turnaround',
    category: 'Pickup & Delivery',
    question: 'How many days does custom stitching take, and is urgent delivery available?',
    answer:
      'Standard bespoke stitching takes 4–5 days for shirts, kurtas, blouses, and trousers, and 6–8 days for multi-piece suits, sherwanis, or bridal lehengas. For weddings or urgent travel, enable our 48-Hour Express Tailoring priority during booking (+₹180 per garment).',
    highlightNote: 'Track every stage live from Cloth Picked Up to Steam-Pressed Delivery.',
  },
  {
    id: 'faq-fabric-supply',
    category: 'Fabric & Pricing',
    question: 'Can I give my own cloth, or can Tailergram supply the fabric as well?',
    answer:
      'Both options are supported on every garment. Provide your own unstitched fabric for ₹0 fabric fee, or pick "Tailergram supplies fabric" to get curated Egyptian cotton, linen, Chanderi silk, or suiting wool sourced directly by our master studio with transparent upfront pricing.',
    highlightNote: 'Use coupon FIRST100 for ₹100 off your first order above ₹400.',
  },
  {
    id: 'faq-alterations',
    category: 'Alterations & Payment',
    question: 'What happens if the fit feels slightly loose or tight after delivery?',
    answer:
      'Every Tailergram garment carries a Free 7-Day Alteration Guarantee. Raise a fitting request directly from the Live Order Tracker or tap our WhatsApp Fitting Desk—our pickup partner collects the outfit, your master tailor refines the fit using the built-in internal seam margin, and we re-deliver at zero extra cost.',
    highlightNote: 'Free doorstep alteration pickup and re-delivery within 7 days of delivery.',
  },
  {
    id: 'faq-payment-cod',
    category: 'Alterations & Payment',
    question: 'Do I have to pay online in advance, or is Cash on Delivery accepted?',
    answer:
      'You can pay however you prefer — UPI, Debit/Credit Card, Net Banking, Wallets, or Cash on Delivery (COD) right at your doorstep after inspecting your finished garment. A GST-ready Tax Invoice is generated automatically for every order.',
    highlightNote: 'Pay via UPI or Cash on Delivery with OTP-confirmed handover.',
  },
  {
    id: 'faq-otp-safety',
    category: 'Pickup & Delivery',
    question: 'How do you keep expensive bridal or silk fabrics safe during transit?',
    answer:
      'Every doorstep pickup and final handover requires a unique 4-digit OTP shared only with you. Your fabric and sample garments are barcode-tagged at pickup, packed in moisture-resistant pouches, and returned steam-pressed on wooden hangers inside breathable cotton garment bags.',
    highlightNote: 'Dedicated Pickup OTP and Delivery OTP on every order.',
  },
  {
    id: 'faq-fit-save',
    category: 'Measurements & Fit',
    question: 'Will my measurements be saved for future reorders?',
    answer:
      'Yes! Once you register your Customer Profile or complete your first order, your measurements and fit preference (Tailored, Regular, or Relaxed) are saved so your next shirt, kurta, or blouse booking auto-fills in seconds without re-measuring.',
    highlightNote: 'One-click profile auto-fill on repeat orders.',
  },
];
