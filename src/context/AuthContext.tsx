import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import {
  supabase,
  isSupabaseConfigured,
  registerSupabaseAutoRefresh,
  testSupabaseConnection,
} from '@/services/supabase';
import type { ProfileRow, SupabaseConnectionResult } from '@/types/supabase';

WebBrowser.maybeCompleteAuthSession();

export interface AuthActionResult {
  ok: boolean;
  message: string;
  needsEmailVerification?: boolean;
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  isLoading: boolean;
  isConfigured: boolean;
  authError: string | null;
  signUp: (email: string, password: string) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signInWithGoogle: () => Promise<AuthActionResult>;
  resetPassword: (email: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
  applyProfileUpdate: (nextProfile: ProfileRow) => void;
  clearAuthError: () => void;
  signOut: () => Promise<void>;
  checkConnection: () => Promise<SupabaseConnectionResult>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mapAuthErrorToTurkish = (
  rawMessage: string,
  code?: string,
  status?: number
): string => {
  const msg = rawMessage.toLowerCase();
  const errCode = (code ?? '').toLowerCase();

  if (
    msg.includes('database error saving new user') ||
    errCode === 'unexpected_failure' ||
    status === 500
  ) {
    return 'Hesap oluşturulurken sunucu tarafında profil kaydı başarısız oldu. Veritabanı trigger/profiles ayarını kontrol edin.';
  }
  if (msg.includes('signups not allowed') || errCode === 'signup_disabled') {
    return 'Yeni üye kaydı şu anda kapalı görünüyor.';
  }
  if (msg.includes('invalid login credentials') || errCode === 'invalid_credentials') {
    return 'E-posta adresi veya şifre hatalı.';
  }
  if (msg.includes('email not confirmed') || errCode === 'email_not_confirmed') {
    return 'E-posta adresiniz henüz doğrulanmamış. Lütfen gelen kutunuzu kontrol edin.';
  }
  if (
    msg.includes('user already registered') ||
    msg.includes('already been registered') ||
    errCode === 'user_already_exists'
  ) {
    return 'Bu e-posta adresiyle zaten bir hesap kayıtlı.';
  }
  if (msg.includes('password should be at least') || errCode === 'weak_password') {
    return 'Şifreniz en az 6 karakter uzunluğunda olmalıdır.';
  }
  if (
    msg.includes('unable to validate email address') ||
    msg.includes('invalid email') ||
    errCode === 'email_address_invalid'
  ) {
    return 'Lütfen geçerli bir e-posta adresi girin.';
  }
  if (
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    errCode === 'over_email_send_rate_limit' ||
    status === 429
  ) {
    return 'Çok fazla deneme yaptınız. Lütfen biraz bekleyip tekrar deneyin.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Bağlantı hatası oluştu. İnternet bağlantınızı kontrol edin.';
  }
  return 'İşlem sırasında beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const isSigningUpRef = React.useRef<boolean>(false);
  const lastLoadedProfileUserIdRef = React.useRef<string | null>(null);

  const loadUserProfile = useCallback(async (userId: string, force = false) => {
    if (!supabase || !isSupabaseConfigured) return;
    if (!force && lastLoadedProfileUserIdRef.current === userId) {
      return;
    }
    lastLoadedProfileUserIdRef.current = userId;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, username, display_name, avatar_url, created_at, updated_at')
        .eq('id', userId)
        .maybeSingle();

      if (!error && data) {
        setProfile(data);
        return;
      }

      // Fallback if display_name migration has not been executed yet (42703)
      if (error && error.code === '42703') {
        const fallback = await supabase
          .from('profiles')
          .select('id, username, avatar_url, created_at, updated_at')
          .eq('id', userId)
          .maybeSingle();
        if (!fallback.error && fallback.data) {
          setProfile(fallback.data);
        }
      }
    } catch {
      lastLoadedProfileUserIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    registerSupabaseAutoRefresh();

    if (!supabase || !isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    const client = supabase;
    let isMounted = true;

    const restoreSession = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (!isMounted) return;

        if (error) {
          setAuthError('Oturum bilgisi doğrulanamadı. Misafir modunda devam edebilirsiniz.');
          setSession(null);
          setProfile(null);
        } else {
          const restored = data.session ?? null;
          setSession(restored);
          setAuthError(null);
          if (restored?.user) {
            await loadUserProfile(restored.user.id);
          } else {
            setProfile(null);
          }
        }
      } catch {
        if (isMounted) {
          setAuthError('Oturum kontrolü sırasında bağlantı hatası oluştu.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    const { data: authListener } = client.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!isMounted || isSigningUpRef.current) return;
        setSession(nextSession ?? null);
        setAuthError(null);
        if (nextSession?.user) {
          loadUserProfile(nextSession.user.id);
        } else {
          lastLoadedProfileUserIdRef.current = null;
          setProfile(null);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadUserProfile]);

  const signUp = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase || !isSupabaseConfigured) {
        return { ok: false, message: 'Supabase bağlantısı yapılandırılmamış.' };
      }

      isSigningUpRef.current = true;
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });

        if (error) {
          console.warn('[AuthContext] signUp error:', {
            status: error.status,
            code: error.code,
            message: error.message,
          });
          return {
            ok: false,
            message: mapAuthErrorToTurkish(error.message, error.code, error.status),
          };
        }

        // Prevent automatic login after registration: clear any session created by signUp
        if (data.session) {
          await supabase.auth.signOut();
        }
        setSession(null);
        setProfile(null);

        return {
          ok: true,
          needsEmailVerification: false,
          message:
            'Hesabınız başarıyla oluşturuldu! Şimdi e-posta ve şifrenizle giriş yapabilirsiniz.',
        };
      } catch {
        return {
          ok: false,
          message: 'Kayıt sırasında bağlantı hatası oluştu.',
        };
      } finally {
        isSigningUpRef.current = false;
      }
    },
    []
  );

  const signInWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false, message: 'Supabase bağlantısı yapılandırılmamış.' };
    }

    const redirectTo = 'animelistem://auth-callback';
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true,
        },
      });

      if (error || !data?.url) {
        return {
          ok: false,
          message: error
            ? mapAuthErrorToTurkish(error.message, error.code, error.status)
            : 'Google giriş bağlantısı oluşturulamadı.',
        };
      }

      const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
      if (result.type === 'cancel' || result.type === 'dismiss') {
        return { ok: false, message: 'Google ile giriş iptal edildi.' };
      }
      if (result.type !== 'success' || !result.url) {
        return { ok: false, message: 'Google ile giriş tamamlanamadı.' };
      }

      const parsedUrl = new URL(result.url);
      const hashParams = new URLSearchParams(
        parsedUrl.hash.startsWith('#') ? parsedUrl.hash.slice(1) : parsedUrl.hash
      );
      const oauthError =
        parsedUrl.searchParams.get('error') || hashParams.get('error');
      const oauthErrorDesc =
        parsedUrl.searchParams.get('error_description') ||
        hashParams.get('error_description');

      if (oauthError) {
        return {
          ok: false,
          message: oauthErrorDesc || 'Google ile giriş sırasında hata oluştu.',
        };
      }

      const code = parsedUrl.searchParams.get('code');
      if (!code) {
        return { ok: false, message: 'Yetkilendirme kodu alınamadı.' };
      }

      const { data: sessionData, error: exchangeError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError || !sessionData.session) {
        return {
          ok: false,
          message: 'Google oturumu başlatılamadı. Lütfen tekrar deneyin.',
        };
      }

      return { ok: true, message: 'Google ile giriş başarılı.' };
    } catch {
      return {
        ok: false,
        message: 'Google ile giriş sırasında bağlantı hatası oluştu.',
      };
    }
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      if (!supabase || !isSupabaseConfigured) {
        return { ok: false, message: 'Supabase bağlantısı yapılandırılmamış.' };
      }

      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          console.warn('[AuthContext] signIn error:', {
            status: error.status,
            code: error.code,
            message: error.message,
          });
          return {
            ok: false,
            message: mapAuthErrorToTurkish(error.message, error.code, error.status),
          };
        }

        if (!data.session) {
          return {
            ok: false,
            message: 'Oturum başlatılamadı. Lütfen tekrar deneyin.',
          };
        }

        return {
          ok: true,
          message: 'Giriş başarılı.',
        };
      } catch {
        return {
          ok: false,
          message: 'Giriş sırasında bağlantı hatası oluştu.',
        };
      }
    },
    []
  );

  const resetPassword = useCallback(
    async (email: string): Promise<AuthActionResult> => {
      if (!supabase || !isSupabaseConfigured) {
        return { ok: false, message: 'Supabase bağlantısı yapılandırılmamış.' };
      }

      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (error) {
          console.warn('[AuthContext] resetPassword error:', {
            status: error.status,
            code: error.code,
            message: error.message,
          });
          return {
            ok: false,
            message: mapAuthErrorToTurkish(error.message, error.code, error.status),
          };
        }
        return {
          ok: true,
          message:
            'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Gelen kutunuzu kontrol edin.',
        };
      } catch {
        return {
          ok: false,
          message: 'Şifre sıfırlama isteği gönderilemedi.',
        };
      }
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadUserProfile(session.user.id, true);
    }
  }, [session?.user, loadUserProfile]);

  const applyProfileUpdate = useCallback((nextProfile: ProfileRow) => {
    lastLoadedProfileUserIdRef.current = nextProfile.id;
    setProfile(nextProfile);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const signOut = useCallback(async () => {
    lastLoadedProfileUserIdRef.current = null;

    if (supabase) {
      try {
        // Always clear local session & AsyncStorage auth tokens regardless of network state
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Ignore errors; local React state is still cleared below
      }
    }

    setSession(null);
    setProfile(null);
    setAuthError(null);
  }, []);

  const checkConnection = useCallback(async () => {
    return testSupabaseConnection();
  }, []);

  const value: AuthContextType = {
    session,
    user: session?.user ?? null,
    profile,
    isLoading,
    isConfigured: isSupabaseConfigured,
    authError,
    signUp,
    signIn,
    signInWithGoogle,
    resetPassword,
    refreshProfile,
    applyProfileUpdate,
    clearAuthError,
    signOut,
    checkConnection,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
