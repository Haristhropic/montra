import { Platform } from 'react-native';
import {
  Budget,
  OutboxOperation,
  SavingGoal,
  Transaction,
  UserProfile,
  Wallet,
} from '../types/finance';

const DEFAULT_BASE_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:3001/api/v1'
    : 'http://localhost:3001/api/v1';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || DEFAULT_BASE_URL;

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export interface SyncPullResponse {
  syncedAt: string;
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingGoal[];
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string>),
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });

    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      try {
        const errBody = await res.json();
        if (errBody?.message) {
          message = Array.isArray(errBody.message)
            ? errBody.message.join(', ')
            : String(errBody.message);
        }
      } catch {
        // ignore JSON parse errors
      }
      throw new Error(message);
    }

    return (await res.json()) as T;
  }

  health() {
    return this.request<{ status: string }>('/health');
  }

  register(body: { email: string; password: string; name: string }) {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  login(body: { email: string; password: string }) {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  googleSignIn(body: { email: string; googleId: string; name?: string }) {
    return this.request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  me() {
    return this.request<UserProfile>('/auth/me');
  }

  pullSync() {
    return this.request<SyncPullResponse>('/sync/pull');
  }

  pushSync(operations: OutboxOperation[]) {
    return this.request<{
      acknowledged: string[];
      failed: { operationId: string; reason: string }[];
      snapshot: SyncPullResponse;
    }>('/sync/push', {
      method: 'POST',
      body: JSON.stringify({ operations }),
    });
  }
}

export const apiClient = new ApiClient();
