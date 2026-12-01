import type { Request, Response } from 'express';

const SAMPLE_MARKET_PRICES = [
  {
    id: 'mkt_basmati_karnal',
    cropName: '1121 Basmati Paddy',
    category: 'Grains & Cereals',
    mandiLocation: 'Karnal Mandi',
    state: 'Haryana',
    unit: 'quintal',
    modalPrice: 4480,
    minPrice: 4250,
    maxPrice: 4690,
    changePercent: 3.4,
    demandLevel: 'High' as const,
    recommendation: 'Export millers active; holding Grade A+ dry lots (<12.5% moisture) favours upper band pricing.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_basmati_mysuru',
    cropName: '1121 Basmati Paddy',
    category: 'Grains & Cereals',
    mandiLocation: 'Mysuru APMC',
    state: 'Karnataka',
    unit: 'quintal',
    modalPrice: 4390,
    minPrice: 4180,
    maxPrice: 4540,
    changePercent: 2.1,
    demandLevel: 'High' as const,
    recommendation: 'Steady regional wholesale off-take; clean jute-sacked lots attract direct buyer bids.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_turmeric_erode',
    cropName: 'Erode Finger Turmeric',
    category: 'Spices',
    mandiLocation: 'Erode Turmeric Market',
    state: 'Tamil Nadu',
    unit: 'quintal',
    modalPrice: 14150,
    minPrice: 13400,
    maxPrice: 14900,
    changePercent: 4.8,
    demandLevel: 'High' as const,
    recommendation: 'High-curcumin organic rhizomes seeing tight supply; test curcumin % before listing.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_turmeric_nizamabad',
    cropName: 'Erode Finger Turmeric',
    category: 'Spices',
    mandiLocation: 'Nizamabad Mandi',
    state: 'Telangana',
    unit: 'quintal',
    modalPrice: 13780,
    minPrice: 13100,
    maxPrice: 14350,
    changePercent: 2.9,
    demandLevel: 'Moderate' as const,
    recommendation: 'Balanced arrivals; polished finger grade clears fastest.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_wheat_sehore',
    cropName: 'Sharbati Wheat',
    category: 'Grains & Cereals',
    mandiLocation: 'Sehore Krishi Upaj Mandi',
    state: 'Madhya Pradesh',
    unit: 'quintal',
    modalPrice: 2940,
    minPrice: 2790,
    maxPrice: 3080,
    changePercent: 1.5,
    demandLevel: 'Steady' as const,
    recommendation: 'Flour millers buying consistently; sort out broken grain for top-quartile realization.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_mango_ratnagiri',
    cropName: 'Alphonso Mango',
    category: 'Fruits',
    mandiLocation: 'Vashi Fruit APMC',
    state: 'Maharashtra',
    unit: 'crates',
    modalPrice: 1820,
    minPrice: 1600,
    maxPrice: 2050,
    changePercent: -1.2,
    demandLevel: 'Moderate' as const,
    recommendation: 'Direct farm-to-retail crates outperform bulk loose auctions by 10–14% in net margin.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_chilli_byadgi',
    cropName: 'Byadgi Kaddi Chilli',
    category: 'Spices',
    mandiLocation: 'Byadgi APMC',
    state: 'Karnataka',
    unit: 'quintal',
    modalPrice: 21400,
    minPrice: 19800,
    maxPrice: 22900,
    changePercent: 5.2,
    demandLevel: 'High' as const,
    recommendation: 'Oleoresin processors bidding aggressively for deep-crimson sun-dried lots.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
  {
    id: 'mkt_cardamom_idukki',
    cropName: 'Green Cardamom (8mm+)',
    category: 'Spices',
    mandiLocation: 'Vandanmedu Auction',
    state: 'Kerala',
    unit: 'kg',
    modalPrice: 2320,
    minPrice: 2150,
    maxPrice: 2480,
    changePercent: 2.7,
    demandLevel: 'High' as const,
    recommendation: 'Festive & export replenishment supporting Grade A+ bold green pods.',
    updatedDate: '2026-11-28',
    isSampleData: true as const,
  },
];

const SAMPLE_TREND_SERIES = [
  {
    cropName: '1121 Basmati Paddy',
    unit: '₹/quintal',
    isSampleData: true as const,
    points: [
      { month: 'Jun', avgPrice: 4120, arrivalsTonnes: 1420 },
      { month: 'Jul', avgPrice: 4190, arrivalsTonnes: 1290 },
      { month: 'Aug', avgPrice: 4240, arrivalsTonnes: 1180 },
      { month: 'Sep', avgPrice: 4310, arrivalsTonnes: 1340 },
      { month: 'Oct', avgPrice: 4395, arrivalsTonnes: 1620 },
      { month: 'Nov', avgPrice: 4480, arrivalsTonnes: 1790 },
    ],
  },
  {
    cropName: 'Erode Finger Turmeric',
    unit: '₹/quintal',
    isSampleData: true as const,
    points: [
      { month: 'Jun', avgPrice: 12650, arrivalsTonnes: 640 },
      { month: 'Jul', avgPrice: 12980, arrivalsTonnes: 610 },
      { month: 'Aug', avgPrice: 13340, arrivalsTonnes: 580 },
      { month: 'Sep', avgPrice: 13520, arrivalsTonnes: 530 },
      { month: 'Oct', avgPrice: 13890, arrivalsTonnes: 495 },
      { month: 'Nov', avgPrice: 14150, arrivalsTonnes: 460 },
    ],
  },
  {
    cropName: 'Sharbati Wheat',
    unit: '₹/quintal',
    isSampleData: true as const,
    points: [
      { month: 'Jun', avgPrice: 2740, arrivalsTonnes: 2150 },
      { month: 'Jul', avgPrice: 2790, arrivalsTonnes: 1980 },
      { month: 'Aug', avgPrice: 2820, arrivalsTonnes: 1840 },
      { month: 'Sep', avgPrice: 2875, arrivalsTonnes: 1760 },
      { month: 'Oct', avgPrice: 2910, arrivalsTonnes: 1690 },
      { month: 'Nov', avgPrice: 2940, arrivalsTonnes: 1610 },
    ],
  },
  {
    cropName: 'Byadgi Kaddi Chilli',
    unit: '₹/quintal',
    isSampleData: true as const,
    points: [
      { month: 'Jun', avgPrice: 19200, arrivalsTonnes: 430 },
      { month: 'Jul', avgPrice: 19650, arrivalsTonnes: 390 },
      { month: 'Aug', avgPrice: 20100, arrivalsTonnes: 365 },
      { month: 'Sep', avgPrice: 20450, arrivalsTonnes: 340 },
      { month: 'Oct', avgPrice: 20920, arrivalsTonnes: 410 },
      { month: 'Nov', avgPrice: 21400, arrivalsTonnes: 455 },
    ],
  },
];

export function getMarketPrices(req: Request, res: Response): void {
  const { category, state, search } = req.query;
  let prices = [...SAMPLE_MARKET_PRICES];

  if (typeof category === 'string' && category !== 'All' && category.trim()) {
    prices = prices.filter((p) => p.category === category.trim());
  }
  if (typeof state === 'string' && state !== 'All' && state.trim()) {
    prices = prices.filter((p) => p.state.toLowerCase() === state.trim().toLowerCase());
  }
  if (typeof search === 'string' && search.trim()) {
    const q = search.trim().toLowerCase();
    prices = prices.filter(
      (p) =>
        p.cropName.toLowerCase().includes(q) ||
        p.mandiLocation.toLowerCase().includes(q) ||
        p.state.toLowerCase().includes(q)
    );
  }

  res.json({
    isSampleData: true,
    datasetNotice:
      'Sample / Reference Mandi Dataset: Prices shown are illustrative benchmark figures for demonstration and planning. Always verify live Agmarknet / e-NAM mandi quotes before final dispatch.',
    prices,
  });
}

export function getMarketTrends(req: Request, res: Response): void {
  const { crop } = req.query;
  const trends =
    typeof crop === 'string' && crop.trim()
      ? SAMPLE_TREND_SERIES.filter((t) =>
          t.cropName.toLowerCase().includes(crop.trim().toLowerCase())
        )
      : SAMPLE_TREND_SERIES;

  res.json({
    isSampleData: true,
    datasetNotice:
      'Sample / Reference 6-Month Historical Dataset: Illustrative seasonal price curves for demonstration.',
    trends,
  });
}
