import React, { useEffect, useState } from 'react';
import { CheckCircle2, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { BuyerProfileFields, SupportedLanguage } from '../types';
import { formatDate } from '../utils/format';

const LANGUAGES: SupportedLanguage[] = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu'];
const BUYER_TYPES: BuyerProfileFields['buyerType'][] = [
  'Wholesaler',
  'Retailer',
  'Exporter',
  'Food Processor',
  'FPO / Cooperative',
];

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('');
  const [stateName, setStateName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>('English');
  const [farmInfo, setFarmInfo] = useState('');

  const [businessName, setBusinessName] = useState('');
  const [buyerLocation, setBuyerLocation] = useState('');
  const [buyerType, setBuyerType] = useState<BuyerProfileFields['buyerType']>('Wholesaler');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    if (user.role === 'farmer') {
      setPhone(user.farmerProfile?.phone || '');
      setVillage(user.farmerProfile?.village || '');
      setDistrict(user.farmerProfile?.district || '');
      setStateName(user.farmerProfile?.state || '');
      setPreferredLanguage(user.farmerProfile?.preferredLanguage || 'English');
      setFarmInfo(user.farmerProfile?.farmInfo || '');
    } else {
      setBusinessName(user.buyerProfile?.businessName || '');
      setPhone(user.buyerProfile?.phone || '');
      setBuyerLocation(user.buyerProfile?.location || '');
      setBuyerType(user.buyerProfile?.buyerType || 'Wholesaler');
    }
  }, [user]);

  if (!user) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const result = await updateProfile({
        name: name.trim(),
        farmerProfile:
          user.role === 'farmer'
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
          user.role === 'buyer'
            ? {
                businessName: businessName.trim(),
                phone: phone.trim(),
                location: buyerLocation.trim(),
                buyerType,
              }
            : undefined,
      });

      showToast(
        result.awardedPoints > 0
          ? `Profile saved! You earned +${result.awardedPoints} reward points.`
          : 'Profile updated successfully.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#14221B]">Account Profile</h1>
          <p className="text-sm text-neutral-600 mt-1">
            {user.email} · <span className="capitalize">{user.role}</span> · Joined{' '}
            {formatDate(user.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="w-4 h-4" />
          <span>
            {user.profileCompleted
              ? 'Profile Verified Complete'
              : 'Complete required fields for +10 reward points'}
          </span>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-neutral-200 p-6 sm:p-8 space-y-5"
      >
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#14221B] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#14221B] mb-1">Phone Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>
        </div>

        {user.role === 'farmer' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#14221B] mb-1">Village</label>
                <input
                  type="text"
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#14221B] mb-1">District</label>
                <input
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#14221B] mb-1">State</label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">
                Preferred Language (Used by AI Assistant)
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as SupportedLanguage)}
                className="w-full sm:w-64 rounded-lg border border-neutral-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">
                Farm Information & Cultivation Profile
              </label>
              <textarea
                rows={3}
                value={farmInfo}
                onChange={(e) => setFarmInfo(e.target.value)}
                placeholder="Acreage, soil type, irrigation facilities, primary seasonal crops..."
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Business Name</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#14221B] mb-1">Buyer Type</label>
              <select
                value={buyerType}
                onChange={(e) => setBuyerType(e.target.value as BuyerProfileFields['buyerType'])}
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                {BUYER_TYPES.map((bt) => (
                  <option key={bt} value={bt}>
                    {bt}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-[#14221B] mb-1">
                Procurement / Delivery Location
              </label>
              <input
                type="text"
                required
                value={buyerLocation}
                onChange={(e) => setBuyerLocation(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-neutral-200 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Profile'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
