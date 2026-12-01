import React, { createContext, useCallback, useContext, useState } from 'react';
import { apiRequest, setAuthToken } from '../services/apiClient';
import type {
  BuyerProfileFields,
  FarmerProfileFields,
  UserProfile,
  UserRole,
} from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  farmerProfile?: FarmerProfileFields;
  buyerProfile?: BuyerProfileFields;
}

interface AuthResponse {
  token: string;
  user: UserProfile;
}

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  demoLogin: (role: UserRole) => Promise<UserProfile>;
  register: (payload: RegisterPayload) => Promise<UserProfile>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: {
    name?: string;
    farmerProfile?: FarmerProfileFields;
    buyerProfile?: BuyerProfileFields;
  }) => Promise<{ user: UserProfile; awardedPoints: number }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const demoLogin = useCallback(async (role: UserRole) => {
    const data = await apiRequest<AuthResponse>('/api/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const data = await apiRequest<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const data = await apiRequest<{ user: UserProfile }>('/api/auth/profile');
    setUser(data.user);
  }, []);

  const updateProfile = useCallback(
    async (payload: {
      name?: string;
      farmerProfile?: FarmerProfileFields;
      buyerProfile?: BuyerProfileFields;
    }) => {
      const data = await apiRequest<{ user: UserProfile; awardedPoints: number }>(
        '/api/auth/profile',
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
      setUser(data.user);
      return data;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        demoLogin,
        register,
        logout,
        refreshProfile,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
