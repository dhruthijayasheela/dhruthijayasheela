import fs from 'fs';
import path from 'path';
import type { DatabaseSchema, StoredNotification } from '../types/models.ts';
import { generateId, hashPassword } from '../utils/crypto.ts';

const DATA_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_FILE = path.join(DATA_DIR, 'agridirect-db.json');

function createSeedDatabase(): DatabaseSchema {
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();

  const farmer1Pass = hashPassword('Farmer@123');
  const farmer2Pass = hashPassword('Farmer@123');
  const buyer1Pass = hashPassword('Buyer@123');
  const buyer2Pass = hashPassword('Buyer@123');

  const farmer1Id = 'usr_farmer_ramesh';
  const farmer2Id = 'usr_farmer_lakshmi';
  const buyer1Id = 'usr_buyer_freshharvest';
  const buyer2Id = 'usr_buyer_deccanfoods';

  const prod1Id = 'prod_basmati_1121';
  const prod2Id = 'prod_alphonso_ratnagiri';
  const prod3Id = 'prod_erode_turmeric';
  const prod4Id = 'prod_sharbati_wheat';
  const prod5Id = 'prod_byadgi_chilli';
  const prod6Id = 'prod_green_cardamom';

  const bid1Id = 'bid_demo_001';
  const bid2Id = 'bid_demo_002';
  const bid3Id = 'bid_demo_003';
  const order1Id = 'ord_demo_001';

  return {
    users: [
      {
        id: farmer1Id,
        name: 'Ramesh Gowda',
        email: 'ramesh.farmer@agridirect.demo',
        passwordHash: farmer1Pass.hash,
        passwordSalt: farmer1Pass.salt,
        role: 'farmer',
        createdAt: daysAgo(30),
        profileCompleted: true,
        profileRewardAwarded: true,
        farmerProfile: {
          phone: '+91 98450 11223',
          village: 'Hunsur',
          district: 'Mysuru',
          state: 'Karnataka',
          preferredLanguage: 'Kannada',
          farmInfo: '14 acres irrigated & rainfed acreage growing Basmati paddy, turmeric, and Byadgi chillies using drip fertigation.',
        },
      },
      {
        id: farmer2Id,
        name: 'Lakshmi Narayanan',
        email: 'lakshmi.farmer@agridirect.demo',
        passwordHash: farmer2Pass.hash,
        passwordSalt: farmer2Pass.salt,
        role: 'farmer',
        createdAt: daysAgo(24),
        profileCompleted: true,
        profileRewardAwarded: true,
        farmerProfile: {
          phone: '+91 94431 55678',
          village: 'Gobichettipalayam',
          district: 'Erode',
          state: 'Tamil Nadu',
          preferredLanguage: 'Tamil',
          farmInfo: '9.5 acres organic-certified turmeric and orchard cultivation with solar pump irrigation.',
        },
      },
      {
        id: buyer1Id,
        name: 'Ananya Deshmukh',
        email: 'ananya.buyer@agridirect.demo',
        passwordHash: buyer1Pass.hash,
        passwordSalt: buyer1Pass.salt,
        role: 'buyer',
        createdAt: daysAgo(28),
        profileCompleted: true,
        profileRewardAwarded: true,
        buyerProfile: {
          businessName: 'FreshHarvest Agro Traders',
          phone: '+91 98201 44321',
          location: 'Navi Mumbai, Maharashtra',
          buyerType: 'Wholesaler',
        },
      },
      {
        id: buyer2Id,
        name: 'Vikram Reddy',
        email: 'vikram.buyer@agridirect.demo',
        passwordHash: buyer2Pass.hash,
        passwordSalt: buyer2Pass.salt,
        role: 'buyer',
        createdAt: daysAgo(18),
        profileCompleted: true,
        profileRewardAwarded: true,
        buyerProfile: {
          businessName: 'Deccan Spice & Grain Exports',
          phone: '+91 99890 77412',
          location: 'Hyderabad, Telangana',
          buyerType: 'Exporter',
        },
      },
    ],
    products: [
      {
        id: prod1Id,
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        farmerLocation: 'Mysuru, Karnataka',
        cropName: 'Aged 1121 Basmati Paddy',
        category: 'Grains & Cereals',
        quantity: 45,
        unit: 'quintal',
        expectedPrice: 4450,
        location: 'Mysuru, Karnataka',
        description:
          'Extra-long grain 1121 Basmati paddy harvested at optimal 12% moisture content. Cleaned, graded, and packed in breathable 50 kg jute sacks.',
        qualityGrade: 'Grade A+',
        harvestDate: '2026-11-10',
        imageUrl: '/src/assets/images/crop_basmati_rice_1796095374960.jpg',
        status: 'Available',
        createdAt: daysAgo(6),
        updatedAt: daysAgo(2),
      },
      {
        id: prod2Id,
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        farmerLocation: 'Mysuru, Karnataka',
        cropName: 'Ratnagiri Alphonso Mangoes',
        category: 'Fruits',
        quantity: 120,
        unit: 'crates',
        expectedPrice: 1850,
        location: 'Ratnagiri Belt, Maharashtra',
        description:
          'Naturally ripened GI-grade Alphonso mango crates (24 fruits per bamboo crate), zero carbide treatment, sorted for export sweetness and aroma.',
        qualityGrade: 'Grade A+',
        harvestDate: '2026-11-22',
        imageUrl: '/src/assets/images/crop_alphonso_mango_1796095375723.jpg',
        status: 'Available',
        createdAt: daysAgo(4),
        updatedAt: daysAgo(1),
      },
      {
        id: prod3Id,
        farmerId: farmer2Id,
        farmerName: 'Lakshmi Narayanan',
        farmerLocation: 'Erode, Tamil Nadu',
        cropName: 'Erode Organic Finger Turmeric',
        category: 'Spices',
        quantity: 30,
        unit: 'quintal',
        expectedPrice: 14200,
        location: 'Erode, Tamil Nadu',
        description:
          'High-curcumin (4.8%+) sun-cured Erode finger turmeric rhizomes grown without synthetic pesticides. Ideal for spice processors and exporters.',
        qualityGrade: 'Organic Certified',
        harvestDate: '2026-11-15',
        imageUrl: '/src/assets/images/crop_turmeric_spice_1796095376517.jpg',
        status: 'Available',
        createdAt: daysAgo(5),
        updatedAt: daysAgo(1),
      },
      {
        id: prod4Id,
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        farmerLocation: 'Mysuru, Karnataka',
        cropName: 'Sharbati Milling Wheat',
        category: 'Grains & Cereals',
        quantity: 60,
        unit: 'quintal',
        expectedPrice: 2950,
        location: 'Sehore Cluster, Madhya Pradesh',
        description:
          'Golden lustre Sharbati wheat with high protein and soft milling texture. Sorted free of foreign matter.',
        qualityGrade: 'Grade A',
        harvestDate: '2026-11-05',
        imageUrl: 'svg:wheat',
        status: 'Partially Sold',
        createdAt: daysAgo(10),
        updatedAt: daysAgo(3),
      },
      {
        id: prod5Id,
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        farmerLocation: 'Mysuru, Karnataka',
        cropName: 'Byadgi Kaddi Dry Chilli',
        category: 'Spices',
        quantity: 18,
        unit: 'quintal',
        expectedPrice: 21500,
        location: 'Haveri, Karnataka',
        description:
          'Deep crimson low-pungency, high-colour-value Byadgi Kaddi chillies sun-dried on raised clean tarps.',
        qualityGrade: 'Grade A+',
        harvestDate: '2026-11-18',
        imageUrl: 'svg:chilli',
        status: 'Available',
        createdAt: daysAgo(3),
        updatedAt: daysAgo(1),
      },
      {
        id: prod6Id,
        farmerId: farmer2Id,
        farmerName: 'Lakshmi Narayanan',
        farmerLocation: 'Erode, Tamil Nadu',
        cropName: 'Idukki Bold Green Cardamom',
        category: 'Spices',
        quantity: 450,
        unit: 'kg',
        expectedPrice: 2350,
        location: 'Idukki, Kerala',
        description:
          '8mm+ bold green cardamom pods cured in temperature-controlled chambers to retain vibrant emerald hue and volatile oil content.',
        qualityGrade: 'Grade A+',
        harvestDate: '2026-11-20',
        imageUrl: 'svg:cardamom',
        status: 'Available',
        createdAt: daysAgo(2),
        updatedAt: daysAgo(1),
      },
    ],
    bids: [
      {
        id: bid1Id,
        productId: prod1Id,
        cropName: 'Aged 1121 Basmati Paddy',
        unit: 'quintal',
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        buyerId: buyer1Id,
        buyerName: 'Ananya Deshmukh',
        buyerBusinessName: 'FreshHarvest Agro Traders',
        buyerLocation: 'Navi Mumbai, Maharashtra',
        offeredPrice: 4520,
        quantity: 20,
        totalAmount: 90400,
        note: 'Ready for farm-gate pickup within 48 hours with digital weighbridge verification.',
        status: 'Pending',
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        id: bid2Id,
        productId: prod3Id,
        cropName: 'Erode Organic Finger Turmeric',
        unit: 'quintal',
        farmerId: farmer2Id,
        farmerName: 'Lakshmi Narayanan',
        buyerId: buyer2Id,
        buyerName: 'Vikram Reddy',
        buyerBusinessName: 'Deccan Spice & Grain Exports',
        buyerLocation: 'Hyderabad, Telangana',
        offeredPrice: 14500,
        quantity: 15,
        totalAmount: 217500,
        note: 'Need curcumin lab certificate copy before dispatch.',
        status: 'Pending',
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        id: bid3Id,
        productId: prod4Id,
        cropName: 'Sharbati Milling Wheat',
        unit: 'quintal',
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        buyerId: buyer1Id,
        buyerName: 'Ananya Deshmukh',
        buyerBusinessName: 'FreshHarvest Agro Traders',
        buyerLocation: 'Navi Mumbai, Maharashtra',
        offeredPrice: 3000,
        quantity: 15,
        totalAmount: 45000,
        note: 'Confirmed repeat bulk lot.',
        status: 'Accepted',
        createdAt: daysAgo(4),
        updatedAt: daysAgo(3),
      },
    ],
    orders: [
      {
        id: order1Id,
        bidId: bid3Id,
        productId: prod4Id,
        cropName: 'Sharbati Milling Wheat',
        quantity: 15,
        unit: 'quintal',
        unitPrice: 3000,
        totalAmount: 45000,
        farmerId: farmer1Id,
        farmerName: 'Ramesh Gowda',
        buyerId: buyer1Id,
        buyerName: 'Ananya Deshmukh',
        status: 'Confirmed',
        createdAt: daysAgo(3),
      },
    ],
    rewards: [
      {
        userId: farmer1Id,
        totalPoints: 100,
        lifetimeEarned: 100,
        lifetimeRedeemed: 0,
        claimedMilestones: ['profile_completed', `listing_${prod1Id}`, `listing_${prod2Id}`, `listing_${prod4Id}`, `listing_${prod5Id}`, `sale_${bid3Id}`],
      },
      {
        userId: farmer2Id,
        totalPoints: 30,
        lifetimeEarned: 30,
        lifetimeRedeemed: 0,
        claimedMilestones: ['profile_completed', `listing_${prod3Id}`, `listing_${prod6Id}`],
      },
      {
        userId: buyer1Id,
        totalPoints: 20,
        lifetimeEarned: 20,
        lifetimeRedeemed: 0,
        claimedMilestones: ['profile_completed', `bid_${bid1Id}`, `bid_${bid3Id}`],
      },
      {
        userId: buyer2Id,
        totalPoints: 15,
        lifetimeEarned: 15,
        lifetimeRedeemed: 0,
        claimedMilestones: ['profile_completed', `bid_${bid2Id}`],
      },
    ],
    rewardTransactions: [
      {
        id: 'rtx_1',
        userId: farmer1Id,
        type: 'earn',
        points: 10,
        action: 'PROFILE_COMPLETE',
        description: 'Completed verified farmer profile',
        createdAt: daysAgo(30),
      },
      {
        id: 'rtx_2',
        userId: farmer1Id,
        type: 'earn',
        points: 40,
        action: 'PRODUCT_LISTING',
        description: 'Created 4 crop listings on AgriDirect Marketplace',
        createdAt: daysAgo(6),
      },
      {
        id: 'rtx_3',
        userId: farmer1Id,
        type: 'earn',
        points: 50,
        action: 'SALE_COMPLETED',
        description: 'Completed sale for Sharbati Milling Wheat (15 quintal)',
        createdAt: daysAgo(3),
      },
      {
        id: 'rtx_4',
        userId: buyer1Id,
        type: 'earn',
        points: 10,
        action: 'PROFILE_COMPLETE',
        description: 'Completed verified buyer profile',
        createdAt: daysAgo(28),
      },
      {
        id: 'rtx_5',
        userId: buyer1Id,
        type: 'earn',
        points: 10,
        action: 'BID_PLACED',
        description: 'Placed competitive bids on Marketplace lots',
        createdAt: daysAgo(1),
      },
    ],
    wallets: [
      { userId: farmer1Id, balance: 62500 },
      { userId: farmer2Id, balance: 18400 },
      { userId: buyer1Id, balance: 250000 },
      { userId: buyer2Id, balance: 320000 },
    ],
    walletTransactions: [
      {
        id: 'wtx_1',
        userId: farmer1Id,
        type: 'credit',
        category: 'demo_topup',
        amount: 17500,
        description: 'Initial Demo Wallet Credit',
        isDemoTransaction: true,
        createdAt: daysAgo(20),
      },
      {
        id: 'wtx_2',
        userId: farmer1Id,
        type: 'credit',
        category: 'crop_sale',
        amount: 45000,
        description: 'Accepted bid settlement: Sharbati Milling Wheat (15 quintal)',
        referenceId: order1Id,
        isDemoTransaction: true,
        createdAt: daysAgo(3),
      },
      {
        id: 'wtx_3',
        userId: buyer1Id,
        type: 'credit',
        category: 'demo_topup',
        amount: 295000,
        description: 'Simulated Demo Escrow Top-Up',
        isDemoTransaction: true,
        createdAt: daysAgo(20),
      },
      {
        id: 'wtx_4',
        userId: buyer1Id,
        type: 'debit',
        category: 'crop_purchase',
        amount: 45000,
        description: 'Crop purchase settlement: Sharbati Milling Wheat (15 quintal)',
        referenceId: order1Id,
        isDemoTransaction: true,
        createdAt: daysAgo(3),
      },
    ],
    equipment: [
      {
        id: 'eq_battery_sprayer',
        name: 'AgriSafe 16L Dual-Pump Battery Sprayer',
        category: 'Sprayers',
        price: 3850,
        maxRedeemablePoints: 100,
        pointValueInr: 5,
        description:
          '16-litre high-density tank with 12V lithium battery, brass telescopic lance, and 4 precision mist nozzles for orchards and row crops.',
        specifications: ['16L Tank Capacity', '6-Hour Battery Run', 'Brass Telescopic Wand', '120 PSI Max Pressure'],
        imageUrl: '/src/assets/images/equip_solar_sprayer_1796095376262.jpg',
        stock: 28,
        unitLabel: '1 unit',
      },
      {
        id: 'eq_drip_kit',
        name: 'AgriFlow 1-Acre Precision Drip Irrigation Kit',
        category: 'Irrigation',
        price: 7400,
        maxRedeemablePoints: 150,
        pointValueInr: 5,
        description:
          'Complete 1-acre inline drip kit with 16mm UV-stabilised lateral pipe, brass pressure regulator gauge, screen filter, and 400 emitters.',
        specifications: ['Covers 1 Acre', '16mm UV Lateral Pipe', 'Brass Pressure Gauge', '4 LPH Pressure Emitters'],
        imageUrl: '/src/assets/images/equip_drip_irrigation_1796095376829.jpg',
        stock: 15,
        unitLabel: '1 acre kit',
      },
      {
        id: 'eq_hybrid_paddy_seed',
        name: 'Kaveri Gold-1121 Certified Paddy Seed Pack',
        category: 'Seeds',
        price: 1650,
        maxRedeemablePoints: 60,
        pointValueInr: 5,
        description:
          'High-germination (92%+) foundation-grade paddy seeds treated for vigorous root establishment and lodging tolerance.',
        specifications: ['10 kg Sealed Bag', '92% Germination Rate', '135-Day Maturity', 'Moisture Controlled'],
        imageUrl: 'svg:seeds',
        stock: 64,
        unitLabel: '10 kg bag',
      },
      {
        id: 'eq_vermi_biofertilizer',
        name: 'BioSoil Enriched Vermicompost & Humic Granules',
        category: 'Fertilizers',
        price: 980,
        maxRedeemablePoints: 40,
        pointValueInr: 5,
        description:
          'Balanced organic soil conditioner enriched with beneficial Azotobacter and potash-mobilising microbes for root zone vitality.',
        specifications: ['25 kg Moisture-Proof Sack', 'OMRI-Style Organic Base', 'Zero Synthetic Fillers', 'Slow-Release Humates'],
        imageUrl: 'svg:fertilizer',
        stock: 90,
        unitLabel: '25 kg sack',
      },
      {
        id: 'eq_carbon_pruner',
        name: 'Forged Carbon-Steel Orchard Pruning & Harvest Kit',
        category: 'Farming Tools',
        price: 1290,
        maxRedeemablePoints: 50,
        pointValueInr: 5,
        description:
          'Ergonomic bypass secateurs, folding harvest sickle, and soil sampling auger forged in high-carbon steel for long orchard life.',
        specifications: ['SK5 Carbon Steel Blades', 'Non-Slip Grip', 'Includes Harvest Sickle', 'Rust-Resistant Coating'],
        imageUrl: 'svg:tools',
        stock: 42,
        unitLabel: '3-piece kit',
      },
      {
        id: 'eq_ppe_spray_kit',
        name: 'FieldGuard Chemical-Resistant Spray PPE Suit',
        category: 'Protective Gear',
        price: 1450,
        maxRedeemablePoints: 50,
        pointValueInr: 5,
        description:
          'Breathable waterproof coverall, dual-cartridge respirator mask, nitrile gauntlet gloves, and anti-fog wraparound goggles.',
        specifications: ['Washable Waterproof Fabric', 'Dual-Filter Respirator', 'Nitrile Gauntlet Gloves', 'Anti-Fog Goggles'],
        imageUrl: 'svg:protective',
        stock: 35,
        unitLabel: '4-piece PPE kit',
      },
    ],
    equipmentOrders: [],
    notifications: [
      {
        id: 'notif_1',
        userId: farmer1Id,
        title: 'New Bid Received',
        message: 'FreshHarvest Agro Traders bid ₹4,520/quintal for 20 quintals of Aged 1121 Basmati Paddy.',
        link: '/bidding',
        read: false,
        createdAt: daysAgo(1),
      },
      {
        id: 'notif_2',
        userId: buyer1Id,
        title: 'Bid Accepted',
        message: 'Ramesh Gowda accepted your bid for 15 quintals of Sharbati Milling Wheat.',
        link: '/bidding',
        read: false,
        createdAt: daysAgo(3),
      },
    ],
    chatHistory: [],
  };
}

class JsonDatabase {
  private data: DatabaseSchema;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(raw) as DatabaseSchema;
      } catch {
        this.data = createSeedDatabase();
        this.persist();
      }
    } else {
      this.data = createSeedDatabase();
      this.persist();
    }
  }

  public getState(): DatabaseSchema {
    return this.data;
  }

  public mutate<T>(mutator: (db: DatabaseSchema) => T): T {
    const result = mutator(this.data);
    this.persist();
    return result;
  }

  public addNotification(notification: Omit<StoredNotification, 'id' | 'read' | 'createdAt'>): StoredNotification {
    const entry: StoredNotification = {
      id: generateId('notif'),
      read: false,
      createdAt: new Date().toISOString(),
      ...notification,
    };
    this.data.notifications.unshift(entry);
    if (this.data.notifications.length > 500) {
      this.data.notifications = this.data.notifications.slice(0, 500);
    }
    this.persist();
    return entry;
  }

  private persist(): void {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmpFile, DB_FILE);
  }
}

export const db = new JsonDatabase();
