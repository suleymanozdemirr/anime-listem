import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/services/supabase';
import { AUTH_THEME } from '@/constants/authTheme';

const DEFAULT_USER_REGEX = /^user_[0-9a-f]{32}$/;
const SETUP_USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export function isDefaultGeneratedUsername(username?: string | null): boolean {
  return Boolean(username && DEFAULT_USER_REGEX.test(username.trim()));
}

export const UsernameSetupModal: React.FC = () => {
  const { user, profile, applyProfileUpdate } = useAuth();

  const visible = Boolean(
    user && profile && isDefaultGeneratedUsername(profile.username)
  );

  const [username, setUsername] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setUsername('');
      setErrorMsg(null);
      setIsSaving(false);
    }
  }, [visible]);

  if (!visible) return null;

  const handleSave = async () => {
    if (isSaving || !user || !supabase) return;
    setErrorMsg(null);

    const normalized = username.trim().toLowerCase();
    if (!SETUP_USERNAME_REGEX.test(normalized)) {
      setErrorMsg(
        'Kullanıcı adı 3-20 karakter olmalı; yalnızca küçük harf (a-z), rakam ve _ içermelidir.'
      );
      return;
    }

    setIsSaving(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ username: normalized })
        .eq('id', user.id)
        .select('id, username, avatar_url, created_at, updated_at')
        .single();

      if (error) {
        if (error.code === '23505') {
          setErrorMsg('Bu ad alınmış');
          return;
        }
        setErrorMsg(`Kullanıcı adı kaydedilemedi: ${error.message}`);
        return;
      }

      if (!data) {
        setErrorMsg('Kullanıcı adı kaydedilemedi.');
        return;
      }

      applyProfileUpdate(data);
    } catch {
      setErrorMsg('Bağlantı hatası oluştu. Lütfen tekrar deneyin.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={() => {}}>
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Text style={styles.logoText}>
              anime<Text style={styles.logoAccent}>listem</Text>
            </Text>
            <Text style={styles.tagline}>Takip Et · Keşfet · Paylaş</Text>

            <Text style={styles.title}>Kullanıcı adını seç</Text>
            <Text style={styles.subtitle}>
              Devam etmek için profilinde görünecek benzersiz bir kullanıcı adı
              belirle.
            </Text>

            {errorMsg && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <View style={styles.inputBox}>
              <Text style={styles.atPrefix}>@</Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="ornek_kullanici"
                placeholderTextColor={AUTH_THEME.muted}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                editable={!isSaving}
                returnKeyType="done"
                onSubmitEditing={handleSave}
                style={styles.input}
              />
            </View>
            <Text style={styles.hint}>3-20 karakter: a-z, 0-9 ve _</Text>

            <Pressable
              onPress={handleSave}
              disabled={isSaving}
              style={({ pressed }) => [
                styles.saveBtn,
                isSaving && styles.disabledBtn,
                pressed && styles.pressed,
              ]}>
              {isSaving ? (
                <ActivityIndicator size="small" color={AUTH_THEME.text} />
              ) : (
                <Text style={styles.saveBtnText}>Kaydet</Text>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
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
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
    gap: 10,
  },
  logoText: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.8,
    color: AUTH_THEME.text,
    textAlign: 'center',
  },
  logoAccent: {
    color: AUTH_THEME.accent,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: AUTH_THEME.muted,
    textAlign: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: AUTH_THEME.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
    color: AUTH_THEME.muted,
    textAlign: 'center',
    marginBottom: 8,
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
    gap: 8,
  },
  atPrefix: {
    fontSize: 16,
    fontWeight: '800',
    color: AUTH_THEME.accent,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: AUTH_THEME.text,
    paddingVertical: 0,
  },
  hint: {
    fontSize: 12,
    color: AUTH_THEME.muted,
    marginBottom: 4,
  },
  saveBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: AUTH_THEME.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: AUTH_THEME.text,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
});
