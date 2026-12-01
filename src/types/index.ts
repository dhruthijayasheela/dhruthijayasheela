export type UserRole = 'farmer' | 'buyer';

export type SupportedLanguage = 'English' | 'Kannada' | 'Hindi' | 'Tamil' | 'Telugu';

export interface FarmerProfileFields {
  phone: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: SupportedLanguage;
  farmInfo: string;
}

export interface BuyerProfileFields {
  businessName: string;
  phone: string;
  location: string;
  buyerType: 'Wholesaler' | 'Retailer' | 'Exporter' | 'Food Processor' | 'FPO / Cooperative';
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  profileCompleted: boolean;
  farmerProfile?: FarmerProfileFields;
  buyerProfile?: BuyerProfileFields;
}

export type CropCategory =
  | 'Grains & Cereals'
  | 'Fruits'
  | 'Vegetables'
  | 'Spices'
  | 'Pulses'
  | 'Oilseeds'
  | 'Cash Crops';

export type CropQualityGrade = 'Grade A+' | 'Grade A' | 'Grade B' | 'Organic Certified';

export interface CropProduct {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerLocation: string;
  cropName: string;
  category: CropCategory;
  quantity: number;
  unit: 'kg' | 'quintal' | 'ton' | 'crates';
  expectedPrice: number;
  location: string;
  description: string;
  qualityGrade: CropQualityGrade;
  harvestDate: string;
  imageUrl: string;
  status: 'Available' | 'Partially Sold' | 'Sold';
  bidsCount: number;
  highestBid?: number;
  createdAt: string;
  updatedAt: string;
}

export type BidStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';

export interface CropBid {
  id: string;
  productId: string;
  cropName: string;
  unit: string;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  buyerBusinessName?: string;
  buyerLocation?: string;
  offeredPrice: number;
  quantity: number;
  totalAmount: number;
  note?: string;
  status: BidStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CropOrder {
  id: string;
  bidId: string;
  productId: string;
  cropName: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalAmount: number;
  farmerId: string;
  farmerName: string;
  buyerId: string;
  buyerName: string;
  status: 'Confirmed' | 'In Transit' | 'Delivered';
  createdAt: string;
}

export interface RewardSummary {
  userId: string;
  totalPoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  transactions: RewardTransaction[];
}

export interface RewardTransaction {
  id: string;
  userId: string;
  type: 'earn' | 'redeem';
  points: number;
  action: string;
  description: string;
  createdAt: string;
}

export interface WalletSummary {
  userId: string;
  balance: number;
  isDemoMode: boolean;
  transactions: WalletTransaction[];
}

export interface WalletTransaction {
  id: string;
  userId: string;
  type: 'credit' | 'debit';
  category: 'demo_topup' | 'crop_sale' | 'crop_purchase' | 'equipment_purchase';
  amount: number;
  description: string;
  referenceId?: string;
  isDemoTransaction: boolean;
  createdAt: string;
}

export type EquipmentCategory =
  | 'Seeds'
  | 'Fertilizers'
  | 'Sprayers'
  | 'Irrigation'
  | 'Farming Tools'
  | 'Protective Gear';

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  price: number;
  maxRedeemablePoints: number;
  pointValueInr: number;
  description: string;
  specifications: string[];
  imageUrl: string;
  stock: number;
  unitLabel: string;
}

export interface EquipmentOrder {
  id: string;
  userId: string;
  items: {
    equipmentId: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  pointsRedeemed: number;
  pointsDiscountInr: number;
  netPaidInr: number;
  shippingAddress: string;
  status: 'Confirmed';
  createdAt: string;
}

export interface MarketPriceRecord {
  id: string;
  cropName: string;
  category: CropCategory;
  mandiLocation: string;
  state: string;
  unit: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  changePercent: number;
  demandLevel: 'High' | 'Moderate' | 'Steady';
  recommendation: string;
  updatedDate: string;
  isSampleData: true;
}

export interface MarketTrendSeries {
  cropName: string;
  unit: string;
  isSampleData: true;
  points: {
    month: string;
    avgPrice: number;
    arrivalsTonnes: number;
  }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: SupportedLanguage;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}
