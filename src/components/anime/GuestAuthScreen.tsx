import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/context/AuthContext';
import { AUTH_THEME } from '@/constants/authTheme';
import { CloseIcon } from '@/components/icons/AppIcons';

export type GuestAuthMode = 'login' | 'register';

interface GuestAuthScreenProps {
  initialMode?: GuestAuthMode;
  onClose?: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MailInputIcon: React.FC<{ color: string }> = ({ color }) => (
  <View style={iconStyles.box}>
    <View
      style={{
        width: 15,
        height: 11,
        borderRadius: 2.5,
        borderWidth: 1.5,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'flex-start',
        overflow: 'hidden',
      }}>
      <View
        style={{
          width: 10,
          height: 10,
          borderRightWidth: 1.5,
          borderBottomWidth: 1.5,
          borderColor: color,
          transform: [{ rotate: '45deg' }, { translateY: -5 }, { translateX: -2 }],
        }}
      />
    </View>
  </View>
);

const LockInputIcon: React.FC<{ color: string }> = ({ color }) => (
  <View style={iconStyles.box}>
    <View
      style={{
        width: 8,
        height: 6,
        borderTopLeftRadius: 4,
        borderTopRightRadius: 4,
        borderWidth: 1.5,
        borderBottomWidth: 0,
        borderColor: color,
        marginBottom: -1,
      }}
    />
    <View
      style={{
        width: 12,
        height: 9,
        borderRadius: 2.5,
        borderWidth: 1.5,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <View
        style={{
          width: 2.2,
          height: 3.2,
          borderRadius: 1,
          backgroundColor: color,
        }}
      />
    </View>
  </View>
);

const GoogleBadge: React.FC = () => (
  <View style={iconStyles.googleCircle}>
    <Text style={iconStyles.googleG}>G</Text>
  </View>
);

const iconStyles = StyleSheet.create({
  box: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F4F4F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleG: {
    fontSize: 13,
    fontWeight: '900',
    color: '#4285F4',
  },
});

export const GuestAuthScreen: React.FC<GuestAuthScreenProps> = ({
  initialMode = 'login',
  onClose,
}) => {
  const { signIn, signUp, signInWithGoogle } = useAuth();

  const [mode, setMode] = useState<GuestAuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  const switchMode = (nextMode: GuestAuthMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
    setVerificationSent(false);
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Lütfen tüm alanları doldurun.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Şifre en az 6 karakter uzunluğunda olmalıdır.');
      return;
    }

    if (mode === 'register') {
      if (!confirmPassword) {
        setErrorMsg('Lütfen şifre tekrarını girin.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Şifreler birbiriyle eşleşmiyor.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        const res = await signUp(trimmedEmail, password);
        if (!res.ok) {
          setErrorMsg(res.message);
          return;
        }
        if (res.needsEmailVerification) {
          setVerificationSent(true);
          setInfoMsg(res.message);
          return;
        }
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        setErrorMsg(null);
        setInfoMsg(res.message);
        return;
      }

      const res = await signIn(trimmedEmail, password);
      if (!res.ok) {
        setErrorMsg(res.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setIsSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok) {
        setErrorMsg(res.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Top-right Close Button (returns to list) */}
          <View style={styles.topBar}>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              disabled={isSubmitting}
              style={({ pressed }) => [
                styles.closeBtn,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Listeye dön">
              <CloseIcon size={16} color={AUTH_THEME.muted} />
            </Pressable>
          </View>

          <View style={styles.centerBody}>
            {/* Wordmark Logo */}
            <Text style={styles.logoText}>
              anime<Text style={styles.logoAccent}>listem</Text>
            </Text>

            {/* Tagline */}
            <Text style={styles.tagline}>Takip Et · Keşfet · Paylaş</Text>

            {/* Prompt */}
            <Text style={styles.promptText}>
              {mode === 'login'
                ? 'Profilini görmek için giriş yap'
                : 'Yeni hesap oluştur'}
            </Text>

            {verificationSent ? (
              <View style={styles.verificationCard}>
                <Text style={styles.verificationTitle}>
                  Doğrulama E-postası Gönderildi
                </Text>
                <Text style={styles.verificationDesc}>{infoMsg}</Text>
                <Pressable
                  onPress={() => switchMode('login')}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.primaryBtnText}>Giriş Yap</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.formStack}>
                {/* Google OAuth White Pill Button */}
                <Pressable
                  onPress={handleGoogleSignIn}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.googleBtn,
                    isSubmitting && styles.disabledBtn,
                    pressed && styles.pressed,
                  ]}>
                  <GoogleBadge />
                  <Text style={styles.googleBtnText}>Google ile Devam Et</Text>
                </Pressable>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>veya</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Error / Info Messages */}
                {errorMsg && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{errorMsg}</Text>
                  </View>
                )}

                {infoMsg && (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>{infoMsg}</Text>
                  </View>
                )}

                {/* Email Input */}
                <View style={styles.inputBox}>
                  <MailInputIcon color={AUTH_THEME.muted} />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="E-posta"
                    placeholderTextColor={AUTH_THEME.muted}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    returnKeyType="next"
                    style={styles.input}
                  />
                </View>

                {/* Password Input */}
                <View style={styles.inputBox}>
                  <LockInputIcon color={AUTH_THEME.muted} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Şifre"
                    placeholderTextColor={AUTH_THEME.muted}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    returnKeyType={mode === 'login' ? 'done' : 'next'}
                    onSubmitEditing={() => {
                      if (mode === 'login') handleSubmit();
                    }}
                    style={styles.input}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={8}
                    style={styles.toggleBtn}>
                    <Text style={styles.toggleText}>
                      {showPassword ? 'Gizle' : 'Göster'}
                    </Text>
                  </Pressable>
                </View>

                {/* Confirm Password Input (Register mode) */}
                {mode === 'register' && (
                  <View style={styles.inputBox}>
                    <LockInputIcon color={AUTH_THEME.muted} />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Şifre Tekrar"
                      placeholderTextColor={AUTH_THEME.muted}
                      secureTextEntry={!showConfirmPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!isSubmitting}
                      returnKeyType="done"
                      onSubmitEditing={handleSubmit}
                      style={styles.input}
                    />
                    <Pressable
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                      hitSlop={8}
                      style={styles.toggleBtn}>
                      <Text style={styles.toggleText}>
                        {showConfirmPassword ? 'Gizle' : 'Göster'}
                      </Text>
                    </Pressable>
                  </View>
                )}

                {/* Full-width Primary Button */}
                <Pressable
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    isSubmitting && styles.disabledBtn,
                    pressed && styles.pressed,
                  ]}>
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color={AUTH_THEME.text} />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {mode === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
                    </Text>
                  )}
                </Pressable>

                {/* Mode Switch Footer */}
                <View style={styles.footerRow}>
                  <Text style={styles.footerMuted}>
                    {mode === 'login'
                      ? 'Hesabın yok mu?'
                      : 'Zaten hesabın var mı?'}
                  </Text>
                  <Pressable
                    onPress={() =>
                      switchMode(mode === 'login' ? 'register' : 'login')
                    }
                    disabled={isSubmitting}
                    hitSlop={8}>
                    <Text style={styles.footerLink}>
                      {mode === 'login' ? 'Kayıt Ol' : 'Giriş Yap'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AUTH_THEME.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 10,
    paddingBottom: 28,
  },
  topBar: {
    alignItems: 'flex-end',
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: AUTH_THEME.card,
    borderWidth: 1,
    borderColor: AUTH_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBody: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: AUTH_THEME.text,
    textAlign: 'center',
  },
  logoAccent: {
    color: AUTH_THEME.accent,
  },
  tagline: {
    marginTop: 6,
    fontSize: 13.5,
    fontWeight: '600',
    color: AUTH_THEME.muted,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  promptText: {
    marginTop: 22,
    marginBottom: 20,
    fontSize: 15,
    fontWeight: '700',
    color: AUTH_THEME.text,
    textAlign: 'center',
  },
  formStack: {
    gap: 12,
  },
  googleBtn: {
    height: 50,
    borderRadius: 25,
    backgroundColor: AUTH_THEME.googleBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: AUTH_THEME.googleText,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: AUTH_THEME.border,
  },
  dividerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: AUTH_THEME.muted,
  },
  inputBox: {
    height: 50,
    borderRadius: 14,
    backgroundColor: AUTH_THEME.card,
    borderWidth: 1,
    borderColor: AUTH_THEME.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: AUTH_THEME.text,
    paddingVertical: 0,
  },
  toggleBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  toggleText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: AUTH_THEME.accent,
  },
  primaryBtn: {
    marginTop: 4,
    height: 50,
    borderRadius: 14,
    backgroundColor: AUTH_THEME.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: AUTH_THEME.text,
  },
  footerRow: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerMuted: {
    fontSize: 13.5,
    color: AUTH_THEME.muted,
  },
  footerLink: {
    fontSize: 13.5,
    fontWeight: '800',
    color: AUTH_THEME.accent,
  },
  errorBox: {
    backgroundColor: AUTH_THEME.errorBg,
    borderWidth: 1,
    borderColor: AUTH_THEME.errorBorder,
    borderRadius: 12,
    padding: 11,
  },
  errorText: {
    color: AUTH_THEME.errorText,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  infoBox: {
    backgroundColor: AUTH_THEME.infoBg,
    borderWidth: 1,
    borderColor: AUTH_THEME.infoBorder,
    borderRadius: 12,
    padding: 11,
  },
  infoText: {
    color: AUTH_THEME.infoText,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  verificationCard: {
    backgroundColor: AUTH_THEME.card,
    borderWidth: 1,
    borderColor: AUTH_THEME.border,
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  verificationTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: AUTH_THEME.text,
  },
  verificationDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    color: AUTH_THEME.muted,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
});
