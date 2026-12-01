import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Coins,
  Gavel,
  LineChart,
  ShieldCheck,
  ShoppingBag,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PLATFORM_METRICS = [
  { label: 'Direct Farm-to-Buyer Margin', value: '0% Middlemen', detail: 'Transparent crop bidding' },
  { label: 'Regional AI Languages', value: '5 Languages', detail: 'EN · KN · HI · TA · TE' },
  { label: 'Sale Completion Reward', value: '+50 Points', detail: 'Redeemable on farm gear' },
  { label: 'Settlement Tracking', value: 'Real-Time', detail: 'Instant bid & order ledger' },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Register as a Farmer or Buyer',
    description:
      'Create a role-specific profile with farm acreage, preferred language, or wholesale procurement location in under two minutes.',
  },
  {
    step: '02',
    title: 'Publish Harvest Lots or Browse Supply',
    description:
      'Farmers list verified crop grades, quantities, and expected prices; buyers search by crop, location, and quality grade.',
  },
  {
    step: '03',
    title: 'Negotiate via Live Bidding',
    description:
      'Buyers submit price and quantity bids. Farmers review bidder profiles and accept or decline with instant order confirmation.',
  },
  {
    step: '04',
    title: 'Grow Smarter with Gemini AI & Rewards',
    description:
      'Consult the multilingual agricultural advisor by text or voice, track market benchmarks, and redeem earned points for tools.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Ramesh Gowda',
    role: 'Paddy & Spice Grower, Hunsur, Mysuru',
    quote:
      'Before AgriDirect, I sold Basmati paddy through three local brokers without knowing wholesale demand. Comparing bids directly and checking Kannada crop drying advice helped me realize ₹420 more per quintal on my last 15-quintal lot.',
  },
  {
    name: 'Ananya Deshmukh',
    role: 'Procurement Lead, FreshHarvest Agro Traders, Navi Mumbai',
    quote:
      'Tracing harvest dates and moisture grades directly from growers cut our sourcing lead time from five days to under 36 hours while keeping clear digital bid records for every dispatch.',
  },
];

export function HomePage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="space-y-12 pb-8">
      {/* Hero Split */}
      <section className="rounded-2xl bg-white border border-neutral-200 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
            <p className="text-xs font-medium text-emerald-800 tracking-wide">
              Direct Agricultural Trade · Multilingual AI Advisory
            </p>
            <h1
              className="mt-3 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-[#14221B] leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              Empowering Farmers. Connecting Markets. Growing Futures.
            </h1>
            <p className="mt-4 text-base text-neutral-600 leading-relaxed max-w-xl">
              AgriDirect connects Indian growers directly with wholesale buyers through transparent
              live crop bidding, market price benchmarks, equipment rewards, and Gemini-powered
              cultivation guidance in five languages.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={isAuthenticated ? (user?.role === 'farmer' ? '/dashboard' : '/marketplace') : '/auth'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-neutral-300 bg-white text-[#14221B] text-sm font-medium hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Marketplace</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[420px]">
            <img
              src="/src/assets/images/hero_agridirect_farm_1796095374968.jpg"
              alt="Terraced Indian agricultural fields at golden hour sunrise"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      {/* Statistics Row */}
      <section aria-label="Platform highlights" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PLATFORM_METRICS.map((item) => (
          <div
            key={item.label}
            className="rounded-xl bg-white border border-neutral-200 p-5 flex flex-col justify-between"
          >
            <p className="text-xs font-medium text-neutral-500">{item.label}</p>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#14221B]">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-neutral-600">{item.detail}</p>
          </div>
        ))}
      </section>

      {/* How It Works */}
      <section className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-10">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#14221B]">
            How AgriDirect Works
          </h2>
          <p className="mt-2 text-sm sm:text-base text-neutral-600">
            One unified workflow from harvest listing to competitive bid settlement and field support.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="pt-4 border-t border-neutral-200">
              <span className="font-mono text-xs font-semibold text-emerald-800">{item.step}.</span>
              <h3 className="mt-2 text-base font-semibold text-[#14221B]">{item.title}</h3>
              <p className="mt-2 text-sm text-neutral-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits for Farmers & Buyers */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#14221B]">Benefits for Farmers</h2>
            <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
              Full visibility over crop pricing, competing buyer offers, and input savings.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-neutral-700">
              <li className="flex items-start gap-2.5">
                <Gavel className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Receive multiple competing offers and accept or reject bids on your terms.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <TrendingUp className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Compare crop price benchmarks across regional mandis before setting expectations.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Coins className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Earn reward points on listings and completed sales; redeem for drip kits and sprayers.</span>
              </li>
            </ul>
          </div>
          <div className="mt-6 pt-5 border-t border-neutral-100">
            <Link
              to="/listings"
              className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              <span>Manage Crop Listings</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h2 className="mt-4 text-2xl font-bold text-[#14221B]">Benefits for Buyers</h2>
            <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
              Source graded agricultural lots directly from verified producers with clear audit trails.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-neutral-700">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>Filter harvests by quality grade, harvest date, location, and expected price.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Gavel className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>Place live competitive bids with lot quantity flexibility and instant status alerts.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <LineChart className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>Track bids, confirmed orders, and wallet settlements in one unified console.</span>
              </li>
            </ul>
          </div>
          <div className="mt-6 pt-5 border-t border-neutral-100">
            <Link
              to="/marketplace"
              className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              <span>Browse Available Crops</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* AI-Powered Agriculture Section */}
      <section className="rounded-2xl bg-[#14221B] text-white p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
              <Bot className="w-4 h-4" />
              <span>Gemini Agricultural Assistant · Voice & Multilingual</span>
            </div>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Practical Agronomic Guidance in Your Local Language
            </h2>
            <p className="mt-3 text-sm sm:text-base text-neutral-300 leading-relaxed max-w-2xl">
              Ask questions about soil preparation, irrigation scheduling, pest symptoms, or
              post-harvest storage in English, Kannada, Hindi, Tamil, or Telugu—using text or
              hands-free voice input with spoken audio playback.
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <Link
              to="/assistant"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              <span>Launch AI Assistant</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section aria-label="User stories" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {TESTIMONIALS.map((t) => (
          <blockquote
            key={t.name}
            className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8 flex flex-col justify-between"
          >
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              “{t.quote}”
            </p>
            <footer className="mt-5 pt-4 border-t border-neutral-100">
              <p className="text-sm font-semibold text-[#14221B]">{t.name}</p>
              <p className="text-xs text-neutral-500 mt-0.5">{t.role}</p>
            </footer>
          </blockquote>
        ))}
      </section>
    </div>
  );
}
