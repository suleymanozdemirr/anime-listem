import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { useAnime } from '@/context/AnimeContext';
import { supabase } from '@/services/supabase';

const DEFAULT_USER_REGEX = /^user_[0-9a-f]{32}$/;
const SETUP_USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export function isDefaultGeneratedUsername(username?: string | null): boolean {
  return Boolean(username && DEFAULT_USER_REGEX.test(username.trim()));
}

export const UsernameSetupModal: React.FC = () => {
  const { user, profile, applyProfileUpdate } = useAuth();
  const { isDarkMode } = useAnime();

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

  const cardBg = isDarkMode ? '#1C1E24' : '#FFFFFF';
  const inputBg = isDarkMode ? '#22252D' : '#F4F4F5';
  const borderCol = isDarkMode ? '#2E323C' : '#E4E4E7';
  const textCol = isDarkMode ? '#FFFFFF' : '#18181B';
  const subCol = isDarkMode ? '#A1A1AA' : '#71717A';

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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {}}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View
          style={[
            styles.card,
            { backgroundColor: cardBg, borderColor: borderCol },
          ]}>
          <Text style={[styles.title, { color: textCol }]}>Kullanıcı adını seç</Text>
          <Text style={[styles.subtitle, { color: subCol }]}>
            Devam etmek için profilinde görünecek benzersiz bir kullanıcı adı belirle.
          </Text>

          {errorMsg && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}

          <TextInput
            value={username}
            onChangeText={setUsername}
            placeholder="ornek_kullanici"
            placeholderTextColor={subCol}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
            editable={!isSaving}
            returnKeyType="done"
            onSubmitEditing={handleSave}
            style={[
              styles.input,
              { backgroundColor: inputBg, borderColor: borderCol, color: textCol },
            ]}
          />
          <Text style={[styles.hint, { color: subCol }]}>
            3-20 karakter: a-z, 0-9 ve _
          </Text>

          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            style={({ pressed }) => [
              styles.saveBtn,
              isSaving && styles.disabledBtn,
              pressed && styles.pressed,
            ]}>
            {isSaving ? (
              <ActivityIndicator size="small" color="#18181B" />
            ) : (
              <Text style={styles.saveBtnText}>Kaydet</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 14.5,
  },
  hint: {
    fontSize: 12,
  },
  saveBtn: {
    marginTop: 4,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#18181B',
  },
  disabledBtn: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
});
