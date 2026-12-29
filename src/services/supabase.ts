import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Database, SupabaseConnectionResult } from '@/types/supabase';

const rawSupabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const supabaseKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

const normalizeSupabaseUrl = (value: string): string => {
  if (!/^https:\/\/[a-z0-9.-]+/i.test(value)) return '';
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
};

const supabaseUrl = normalizeSupabaseUrl(rawSupabaseUrl);

export const isSupabaseConfigured =
  supabaseUrl.length > 0 && supabaseKey.length > 0;

/**
 * SSR-safe storage adapter for Expo (Android, iOS, and Web server rendering).
 */
const safeStorage = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return null;
    }
    return AsyncStorage.getItem(key);
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    await AsyncStorage.setItem(key, value);
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }
    await AsyncStorage.removeItem(key);
  },
};

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseKey, {
      auth: {
        storage: safeStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    })
  : null;

/**
 * Keeps Supabase auth token auto-refresh active only while the app is in foreground.
 */
let isAppStateListenerAttached = false;

export function registerSupabaseAutoRefresh(): void {
  if (!supabase || isAppStateListenerAttached || Platform.OS === 'web') {
    return;
  }
  isAppStateListenerAttached = true;

  if (AppState.currentState === 'active') {
    supabase.auth.startAutoRefresh();
  }

  AppState.addEventListener('change', (nextState) => {
    if (!supabase) return;
    if (nextState === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

/**
 * Resolves the authenticated user ID from the local Supabase session,
 * refreshing expired access tokens when needed without extra /auth/v1/user calls.
 * Preserves local session on transient network errors; signs out locally only on invalid/revoked tokens.
 */
export async function resolveActiveSessionUserId(): Promise<string> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('Supabase bağlantısı yapılandırılmamış.');
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('network') || msg.includes('fetch')) {
      throw new Error('İnternet bağlantısı kurulamadı. Değişiklik geri alındı.');
    }
    throw new Error('Oturum doğrulanamadı. Lütfen tekrar giriş yapın.');
  }

  const session = data.session;
  if (!session?.user) {
    throw new Error('Bu işlem için aktif bir kullanıcı oturumu gerekiyor.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expiresAt = session.expires_at ?? 0;

  // Refresh if expired or within 30 seconds of expiry
  if (expiresAt > 0 && expiresAt - nowSec < 30) {
    const { data: refreshed, error: refreshError } =
      await supabase.auth.refreshSession();

    if (refreshError) {
      const rMsg = refreshError.message.toLowerCase();
      const isNetworkErr =
        refreshError.name === 'AuthRetryableFetchError' ||
        rMsg.includes('network') ||
        rMsg.includes('fetch');

      if (isNetworkErr) {
        throw new Error('İnternet bağlantısı kurulamadı. Değişiklik geri alındı.');
      }

      // Token is genuinely invalid/revoked: clear local session so AuthContext stays in sync
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
      throw new Error('Oturum süresi doldu. Lütfen tekrar giriş yapın.');
    }

    if (refreshed.session?.user) {
      return refreshed.session.user.id;
    }
  }

  return session.user.id;
}

/**
 * Lightweight database connectivity check (no sensitive data logged or exposed).
 */
export async function testSupabaseConnection(): Promise<SupabaseConnectionResult> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message:
        'Supabase yapılandırması eksik. .env dosyasına EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY ekleyin.',
    };
  }

  try {
    const { error } = await supabase
      .from('profiles')
      .select('id')
      .limit(1);

    if (error) {
      return {
        ok: false,
        message: 'Veritabanı bağlantısı kurulamadı. RLS veya ağ ayarlarını kontrol edin.',
      };
    }

    return {
      ok: true,
      message: 'Supabase veritabanı bağlantısı başarılı.',
    };
  } catch {
    return {
      ok: false,
      message: 'Supabase sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edin.',
    };
  }
}
