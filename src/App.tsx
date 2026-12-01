/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './layouts/AppShell';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { AuthPage } from './pages/AuthPage';
import { EquipmentStorePage } from './pages/EquipmentStorePage';
import { FarmerDashboardPage } from './pages/FarmerDashboardPage';
import { HomePage } from './pages/HomePage';
import { LiveBiddingPage } from './pages/LiveBiddingPage';
import { MarketIntelligencePage } from './pages/MarketIntelligencePage';
import { MarketplacePage } from './pages/MarketplacePage';
import { MyListingsPage } from './pages/MyListingsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RewardsPage } from './pages/RewardsPage';
import { WalletPage } from './pages/WalletPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/listings" element={<MyListingsPage />} />
              <Route path="/bidding" element={<LiveBiddingPage />} />
              <Route path="/assistant" element={<AiAssistantPage />} />
              <Route path="/market" element={<MarketIntelligencePage />} />
              <Route path="/rewards" element={<RewardsPage />} />
              <Route path="/equipment" element={<EquipmentStorePage />} />
              <Route path="/wallet" element={<WalletPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute requiredRole="farmer">
                    <FarmerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
