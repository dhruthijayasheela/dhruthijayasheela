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

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  role: UserRole;
  createdAt: string;
  profileCompleted: boolean;
  profileRewardAwarded: boolean;
  farmerProfile?: FarmerProfileFields;
  buyerProfile?: BuyerProfileFields;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
  profileCompleted: boolean;
  farmerProfile?: FarmerProfileFields;
  buyerProfile?: BuyerProfileFields;
}

export interface StoredProduct {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerLocation: string;
  cropName: string;
  category:
    | 'Grains & Cereals'
    | 'Fruits'
    | 'Vegetables'
    | 'Spices'
    | 'Pulses'
    | 'Oilseeds'
    | 'Cash Crops';
  quantity: number;
  unit: 'kg' | 'quintal' | 'ton' | 'crates';
  expectedPrice: number;
  location: string;
  description: string;
  qualityGrade: 'Grade A+' | 'Grade A' | 'Grade B' | 'Organic Certified';
  harvestDate: string;
  imageUrl: string;
  status: 'Available' | 'Partially Sold' | 'Sold';
  createdAt: string;
  updatedAt: string;
}

export interface StoredBid {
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
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface StoredOrder {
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

export interface StoredRewardAccount {
  userId: string;
  totalPoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  claimedMilestones: string[];
}

export interface StoredRewardTransaction {
  id: string;
  userId: string;
  type: 'earn' | 'redeem';
  points: number;
  action: string;
  description: string;
  createdAt: string;
}

export interface StoredWallet {
  userId: string;
  balance: number;
}

export interface StoredWalletTransaction {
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

export interface StoredEquipment {
  id: string;
  name: string;
  category:
    | 'Seeds'
    | 'Fertilizers'
    | 'Sprayers'
    | 'Irrigation'
    | 'Farming Tools'
    | 'Protective Gear';
  price: number;
  maxRedeemablePoints: number;
  pointValueInr: number;
  description: string;
  specifications: string[];
  imageUrl: string;
  stock: number;
  unitLabel: string;
}

export interface StoredEquipmentOrder {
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

export interface StoredNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface StoredChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  language: SupportedLanguage;
  createdAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  products: StoredProduct[];
  bids: StoredBid[];
  orders: StoredOrder[];
  rewards: StoredRewardAccount[];
  rewardTransactions: StoredRewardTransaction[];
  wallets: StoredWallet[];
  walletTransactions: StoredWalletTransaction[];
  equipment: StoredEquipment[];
  equipmentOrders: StoredEquipmentOrder[];
  notifications: StoredNotification[];
  chatHistory: StoredChatMessage[];
}
