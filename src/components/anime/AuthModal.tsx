import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useAnime } from '@/context/AnimeContext';
import { CloseIcon } from '@/components/icons/AppIcons';

export type AuthModalMode = 'login' | 'register';

interface AuthModalProps {
  visible: boolean;
  initialMode: AuthModalMode;
  onClose: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthModal: React.FC<AuthModalProps> = ({
  visible,
  initialMode,
  onClose,
}) => {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth();
  const { isDarkMode } = useAnime();

  const [mode, setMode] = useState<AuthModalMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);

  useEffect(() => {
    if (visible) {
      setMode(initialMode);
      setErrorMsg(null);
      setInfoMsg(null);
      setVerificationSent(false);
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
    }
  }, [visible, initialMode]);

  const bg = isDarkMode ? '#121316' : '#FFFFFF';
  const cardBg = isDarkMode ? '#1C1E24' : '#F9FAFB';
  const inputBg = isDarkMode ? '#22252D' : '#F4F4F5';
  const borderCol = isDarkMode ? '#2E323C' : '#E4E4E7';
  const textCol = isDarkMode ? '#FFFFFF' : '#18181B';
  const subCol = isDarkMode ? '#A1A1AA' : '#71717A';

  const switchMode = (nextMode: AuthModalMode) => {
    if (isSubmitting) return;
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
    setVerificationSent(false);
    setPassword('');
    setConfirmPassword('');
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
        // Redirect directly to Login screen with success message (no auto-login)
        setMode('login');
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        setErrorMsg(null);
        setInfoMsg(res.message);
        return;
      } else {
        const res = await signIn(trimmedEmail, password);
        if (!res.ok) {
          setErrorMsg(res.message);
          return;
        }
        onClose();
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
        return;
      }
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (isSubmitting) return;
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Şifre sıfırlama için önce e-posta adresinizi girin.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi girin.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await resetPassword(trimmedEmail);
      if (!res.ok) {
        setErrorMsg(res.message);
      } else {
        setInfoMsg(res.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: bg }]}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Top Bar */}
            <View style={styles.topRow}>
              <Text style={[styles.headerTitle, { color: textCol }]}>
                {mode === 'register' ? 'Hesap Oluştur' : 'Giriş Yap'}
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={10}
                style={[styles.closeBtn, { backgroundColor: inputBg }]}
                accessibilityRole="button"
                accessibilityLabel="Kapat">
                <CloseIcon size={15} color={subCol} />
              </Pressable>
            </View>

            <Text style={[styles.subtitle, { color: subCol }]}>
              {mode === 'register'
                ? 'Anime listeni buluta kaydetmek için ücretsiz hesap oluştur.'
                : 'Kayıtlı anime listene ve favorilerine erişmek için giriş yap.'}
            </Text>

            {/* Email Verification Pending Card */}
            {verificationSent ? (
              <View
                style={[
                  styles.verificationCard,
                  { backgroundColor: cardBg, borderColor: borderCol },
                ]}>
                <Text style={[styles.verificationTitle, { color: textCol }]}>
                  Doğrulama E-postası Gönderildi
                </Text>
                <Text style={[styles.verificationDesc, { color: subCol }]}>
                  {infoMsg}
                </Text>
                <Pressable
                  onPress={() => switchMode('login')}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={styles.primaryBtnText}>Giriş Ekranına Dön</Text>
                </Pressable>
              </View>
            ) : (
              <View
                style={[
                  styles.formCard,
                  { backgroundColor: cardBg, borderColor: borderCol },
                ]}>
                {/* Error Banner */}
                {errorMsg && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorText}>{errorMsg}</Text>
                  </View>
                )}

                {/* Info Banner */}
                {infoMsg && (
                  <View style={styles.infoBox}>
                    <Text style={styles.infoText}>{infoMsg}</Text>
                  </View>
                )}

                {/* Email */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: textCol }]}>E-posta</Text>
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="ornek@eposta.com"
                    placeholderTextColor={subCol}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    style={[
                      styles.input,
                      { backgroundColor: inputBg, borderColor: borderCol, color: textCol },
                    ]}
                  />
                </View>

                {/* Password */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: textCol }]}>Şifre</Text>
                  <View
                    style={[
                      styles.passwordRow,
                      { backgroundColor: inputBg, borderColor: borderCol },
                    ]}>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      placeholder="En az 6 karakter"
                      placeholderTextColor={subCol}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!isSubmitting}
                      style={[styles.passwordInput, { color: textCol }]}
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
                </View>

                {/* Confirm Password (Register only) */}
                {mode === 'register' && (
                  <View style={styles.fieldGroup}>
                    <Text style={[styles.label, { color: textCol }]}>Şifre Tekrar</Text>
                    <View
                      style={[
                        styles.passwordRow,
                        { backgroundColor: inputBg, borderColor: borderCol },
                      ]}>
                      <TextInput
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder="Şifrenizi tekrar girin"
                        placeholderTextColor={subCol}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!isSubmitting}
                        style={[styles.passwordInput, { color: textCol }]}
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
                  </View>
                )}

                {/* Forgot Password Link (Login only) */}
                {mode === 'login' && (
                  <Pressable
                    onPress={handleForgotPassword}
                    disabled={isSubmitting}
                    hitSlop={8}
                    style={styles.forgotBtn}>
                    <Text style={styles.forgotText}>Şifremi Unuttum</Text>
                  </Pressable>
                )}

                {/* Primary Submit CTA */}
                <Pressable
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    isSubmitting && styles.disabledBtn,
                    pressed && styles.pressed,
                  ]}>
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#18181B" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {mode === 'register' ? 'Hesap Oluştur' : 'Giriş Yap'}
                    </Text>
                  )}
                </Pressable>

                {/* Divider */}
                <View style={styles.dividerRow}>
                  <View style={[styles.dividerLine, { backgroundColor: borderCol }]} />
                  <Text style={[styles.dividerText, { color: subCol }]}>veya</Text>
                  <View style={[styles.dividerLine, { backgroundColor: borderCol }]} />
                </View>

                {/* Google OAuth Button */}
                <Pressable
                  onPress={handleGoogleSignIn}
                  disabled={isSubmitting}
                  style={({ pressed }) => [
                    styles.googleBtn,
                    { backgroundColor: inputBg, borderColor: borderCol },
                    isSubmitting && styles.disabledBtn,
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.googleBtnText, { color: textCol }]}>
                    Google ile devam et
                  </Text>
                </Pressable>
              </View>
            )}

            {/* Mode Switch Footer */}
            {!verificationSent && (
              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: subCol }]}>
                  {mode === 'register'
                    ? 'Zaten hesabın var mı?'
                    : 'Henüz hesabın yok mu?'}
                </Text>
                <Pressable
                  onPress={() => switchMode(mode === 'register' ? 'login' : 'register')}
                  disabled={isSubmitting}
                  hitSlop={8}>
                  <Text style={styles.switchAction}>
                    {mode === 'register' ? 'Giriş Yap' : 'Kayıt Ol'}
                  </Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600',
  },
  googleBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 20,
  },
  formCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  verificationCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  verificationTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  verificationDesc: {
    fontSize: 14,
    lineHeight: 20,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    height: 46,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14.5,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 46,
    borderRadius: 11,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 10,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 0,
  },
  toggleBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  toggleText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFBE1A',
  },
  forgotBtn: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFBE1A',
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#18181B',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.85,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    color: '#F87171',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  infoBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  infoText: {
    color: '#34D399',
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 18,
  },
  switchLabel: {
    fontSize: 13.5,
  },
  switchAction: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFBE1A',
  },
});
