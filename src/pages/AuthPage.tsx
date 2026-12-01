import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sprout, Store, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiRequest } from '../services/apiClient';
import type { BuyerProfileFields, SupportedLanguage, UserRole } from '../types';

type AuthMode = 'login' | 'register' | 'forgot';

const LANGUAGES: SupportedLanguage[] = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu'];
const BUYER_TYPES: BuyerProfileFields['buyerType'][] = [
  'Wholesaler',
  'Retailer',
  'Exporter',
  'Food Processor',
  'FPO / Cooperative',
];

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [role, setRole] = useState<UserRole>('farmer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Farmer fields
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>('English');
  const [farmInfo, setFarmInfo] = useState('');

  // Buyer fields
  const [businessName, setBusinessName] = useState('');
  const [buyerLocation, setBuyerLocation] = useState('');
  const [buyerType, setBuyerType] = useState<BuyerProfileFields['buyerType']>('Wholesaler');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const { login, register, demoLogin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = (location.state as { from?: string } | null)?.from;

  const handleSuccessRedirect = (signedInRole: UserRole) => {
    if (returnTo && returnTo !== '/auth') {
      navigate(returnTo, { replace: true });
      return;
    }
    navigate(signedInRole === 'farmer' ? '/dashboard' : '/marketplace', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const loggedUser = await login(email.trim(), password);
        showToast(`Welcome back, ${loggedUser.name}.`);
        handleSuccessRedirect(loggedUser.role);
      } else if (mode === 'register') {
        const createdUser = await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          farmerProfile:
            role === 'farmer'
              ? {
                  phone: phone.trim(),
                  village: village.trim(),
                  district: district.trim(),
                  state: stateName.trim(),
                  preferredLanguage,
                  farmInfo: farmInfo.trim(),
                }
              : undefined,
          buyerProfile:
            role === 'buyer'
              ? {
                  businessName: businessName.trim(),
                  phone: phone.trim(),
                  location: buyerLocation.trim(),
                  buyerType,
                }
              : undefined,
        });
        showToast(
          createdUser.profileCompleted
            ? 'Account created! +10 reward points earned for completing your profile.'
            : 'Account created! Complete your profile anytime for +10 reward points.'
        );
        handleSuccessRedirect(createdUser.role);
      } else {
        const res = await apiRequest<{ message: string }>('/api/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email: email.trim() }),
        });
        setInfoMessage(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoSignIn = async (demoRole: UserRole) => {
    setError('');
    setSubmitting(true);
    try {
      const demoUser = await demoLogin(demoRole);
      showToast(`Signed in as ${demoUser.name} (${demoUser.role}).`);
      handleSuccessRedirect(demoUser.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo session.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4">
      <div className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-neutral-200 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-[#14221B]">
              {mode === 'login'
                ? 'Sign In to AgriDirect'
                : mode === 'register'
                ? 'Create Your Account'
                : 'Reset Password'}
            </h1>
            <p className="text-sm text-neutral-600 mt-1">
              {mode === 'login'
                ? 'Access your marketplace listings, live bids, AI advisor, and wallet.'
                : mode === 'register'
                ? 'Choose Farmer or Buyer role to personalize your agricultural workspace.'
                : 'Enter your registered email address.'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-lg self-start">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setInfoMessage('');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'login' ? 'bg-white text-[#14221B] shadow-xs' : 'text-neutral-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
                setInfoMessage('');
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'register' ? 'bg-white text-[#14221B] shadow-xs' : 'text-neutral-600'
              }`}
            >
              Register
            </button>
          </div>
        </div>

        {/* Instant Demo Access */}
        <div className="mt-5 rounded-xl bg-[#F8F7F4] border border-neutral-200 p-4">
          <p className="text-xs font-semibold text-[#14221B]">
            Quick Demo Access (Sample Accounts)
          </p>
          <p className="text-xs text-neutral-600 mt-0.5">
            Explore seeded crops, live bids, rewards, and wallet workflows immediately.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSignIn('farmer')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60"
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>Demo Farmer (Ramesh Gowda)</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemoSignIn('buyer')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-neutral-300 bg-white text-[#14221B] text-xs font-medium hover:bg-neutral-50 transition-colors disabled:opacity-60"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Demo Buyer (FreshHarvest Traders)</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}
          {infoMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900">
              {infoMessage}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-2">
                Select Account Role
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('farmer')}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                    role === 'farmer'
                      ? 'border-emerald-700 bg-emerald-50/50'
                      : 'border-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  <Sprout className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#14221B]">Farmer / Producer</p>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      List harvests, accept bids, earn points, and buy equipment.
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('buyer')}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border text-left transition-colors ${
                    role === 'buyer'
                      ? 'border-emerald-700 bg-emerald-50/50'
                      : 'border-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  <Store className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-[#14221B]">Wholesale / Buyer</p>
                    <p className="text-xs text-neutral-600 mt-0.5">
                      Search crop lots, place bids, and manage procurement orders.
                    </p>
                  </div>
                </button>
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-[#14221B] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-[#14221B]">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                    }}
                    className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          {mode === 'register' && role === 'farmer' && (
            <div className="pt-2 border-t border-neutral-200 space-y-3">
              <p className="text-xs font-semibold text-neutral-700">
                Farmer Details (Optional now — complete for +10 reward points)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {LANGUAGES.map((lang) => (
                    <option key={lang} value={lang}>
                      Preferred Language: {lang}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="Village"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="District"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700 sm:col-span-2"
                />
              </div>
              <textarea
                rows={2}
                value={farmInfo}
                onChange={(e) => setFarmInfo(e.target.value)}
                placeholder="Farm acreage, primary crops, irrigation type..."
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          {mode === 'register' && role === 'buyer' && (
            <div className="pt-2 border-t border-neutral-200 space-y-3">
              <p className="text-xs font-semibold text-neutral-700">
                Buyer Details (Optional now — complete for +10 reward points)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Business / Firm Name"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <select
                  value={buyerType}
                  onChange={(e) =>
                    setBuyerType(e.target.value as BuyerProfileFields['buyerType'])
                  }
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                >
                  {BUYER_TYPES.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
                <input
                  type="text"
                  value={buyerLocation}
                  onChange={(e) => setBuyerLocation(e.target.value)}
                  placeholder="City / Market Location"
                  className="rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center justify-between gap-4">
            {mode === 'forgot' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setInfoMessage('');
                }}
                className="text-sm font-medium text-neutral-600 hover:text-[#14221B]"
              >
                Back to Sign In
              </button>
            ) : (
              <span className="text-xs text-neutral-500">
                Session tokens are kept securely in memory.
              </span>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <span>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                  ? 'Create Account'
                  : 'Request Reset'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
