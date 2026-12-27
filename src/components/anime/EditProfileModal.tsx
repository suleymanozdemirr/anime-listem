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
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/context/AuthContext';
import { useAnime } from '@/context/AnimeContext';
import {
  supabaseProfileService,
  validateDisplayName,
  validateUsername,
  MAX_AVATAR_BYTES,
} from '@/services/supabaseProfileService';
import { CloseIcon } from '@/components/icons/AppIcons';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

interface PickedAvatar {
  uri: string;
  base64?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  onClose,
}) => {
  const { user, profile, applyProfileUpdate, refreshProfile } = useAuth();
  const { isDarkMode } = useAnime();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [pickedAvatar, setPickedAvatar] = useState<PickedAvatar | null>(null);
  const [removeExistingAvatar, setRemoveExistingAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      const initialDisplay =
        profile?.display_name?.trim() ||
        profile?.username?.trim() ||
        (user?.email ? user.email.split('@')[0] : '');
      setDisplayName(initialDisplay);
      setUsername(profile?.username ?? '');
      setPickedAvatar(null);
      setRemoveExistingAvatar(false);
      setErrorMsg(null);
    }
  }, [visible, profile, user?.email]);

  const bg = isDarkMode ? '#121316' : '#FFFFFF';
  const cardBg = isDarkMode ? '#1C1E24' : '#F9FAFB';
  const inputBg = isDarkMode ? '#22252D' : '#F4F4F5';
  const borderCol = isDarkMode ? '#2E323C' : '#E4E4E7';
  const textCol = isDarkMode ? '#FFFFFF' : '#18181B';
  const subCol = isDarkMode ? '#A1A1AA' : '#71717A';

  const previewAvatarUri = pickedAvatar?.uri || (!removeExistingAvatar ? profile?.avatar_url : null) || null;
  const fallbackInitial = (displayName || username || user?.email || 'U')
    .slice(0, 1)
    .toUpperCase();

  const handlePickImage = async () => {
    if (isSaving) return;
    setErrorMsg(null);

    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setErrorMsg('Galeri erişim izni verilmedi. Ayarlardan izin verebilirsiniz.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      if (typeof asset.fileSize === 'number' && asset.fileSize > MAX_AVATAR_BYTES) {
        setErrorMsg('Seçilen fotoğraf 5 MB sınırını aşıyor. Lütfen daha küçük bir görsel seçin.');
        return;
      }

      setPickedAvatar({
        uri: asset.uri,
        base64: asset.base64,
        mimeType: asset.mimeType,
        fileSize: asset.fileSize,
      });
      setRemoveExistingAvatar(false);
    } catch {
      setErrorMsg('Fotoğraf seçilirken bir hata oluştu.');
    }
  };

  const handleCancelPhotoSelection = () => {
    if (isSaving) return;
    setPickedAvatar(null);
    setRemoveExistingAvatar(false);
    setErrorMsg(null);
  };

  const handleRemoveExistingAvatar = () => {
    if (isSaving) return;
    setPickedAvatar(null);
    setRemoveExistingAvatar(true);
    setErrorMsg(null);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setErrorMsg(null);

    const displayValidation = validateDisplayName(displayName);
    if (!displayValidation.valid) {
      setErrorMsg(displayValidation.error ?? 'Geçersiz görünen ad.');
      return;
    }

    const usernameValidation = validateUsername(username);
    if (!usernameValidation.valid) {
      setErrorMsg(usernameValidation.error ?? 'Geçersiz kullanıcı adı.');
      return;
    }

    setIsSaving(true);
    let newlyUploadedPath: string | null = null;

    try {
      if (usernameValidation.normalized !== (profile?.username ?? '').toLowerCase()) {
        const available = await supabaseProfileService.checkUsernameAvailable(
          usernameValidation.normalized
        );
        if (!available) {
          setErrorMsg('Bu kullanıcı adı başka bir kullanıcı tarafından kullanılıyor.');
          return;
        }
      }

      const previousAvatarUrl = profile?.avatar_url ?? null;
      let nextAvatarUrl: string | null | undefined = previousAvatarUrl;

      // 1. Upload new photo first (with versioned filename)
      if (pickedAvatar) {
        setSaveStatus('Fotoğraf yükleniyor...');
        const uploaded = await supabaseProfileService.uploadAvatar(pickedAvatar);
        nextAvatarUrl = uploaded.publicUrl;
        newlyUploadedPath = uploaded.filePath;
      } else if (removeExistingAvatar) {
        nextAvatarUrl = null;
      }

      // 2. Update profiles.avatar_url + display_name + username
      setSaveStatus('Profil kaydediliyor...');
      const updatedProfile = await supabaseProfileService.updateProfile({
        displayName: displayValidation.normalized,
        username: usernameValidation.normalized,
        avatarUrl: nextAvatarUrl,
      });

      // 3. Apply updated profile immediately to UI state
      applyProfileUpdate(updatedProfile);

      // 4. Delete old storage photo ONLY AFTER profile update succeeds
      if ((pickedAvatar || removeExistingAvatar) && previousAvatarUrl) {
        supabaseProfileService.deleteOwnedAvatarByUrl(previousAvatarUrl).catch(() => {});
      }

      refreshProfile().catch(() => {});
      onClose();
    } catch (err: unknown) {
      // If a new file was uploaded but profile update failed, clean up the orphan upload
      if (newlyUploadedPath) {
        supabaseProfileService.deleteOwnedAvatarByPath(newlyUploadedPath).catch(() => {});
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Profil güncellenirken bir hata oluştu.'
      );
    } finally {
      setIsSaving(false);
      setSaveStatus(null);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={isSaving ? undefined : onClose}>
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
                Profili Düzenle
              </Text>
              <Pressable
                onPress={onClose}
                disabled={isSaving}
                hitSlop={10}
                style={[styles.closeBtn, { backgroundColor: inputBg }]}
                accessibilityRole="button"
                accessibilityLabel="Kapat">
                <CloseIcon size={15} color={subCol} />
              </Pressable>
            </View>

            {/* Avatar Picker */}
            <View style={styles.avatarSection}>
              <Pressable
                onPress={handlePickImage}
                disabled={isSaving}
                style={({ pressed }) => [
                  styles.avatarTouchable,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Profil fotoğrafını değiştir">
                {previewAvatarUri ? (
                  <Image
                    source={previewAvatarUri}
                    style={styles.avatarImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.avatarFallback, { backgroundColor: inputBg }]}>
                    <Text style={styles.avatarInitial}>{fallbackInitial}</Text>
                  </View>
                )}
                <View style={styles.editBadge}>
                  <Text style={styles.editBadgeText}>✎</Text>
                </View>
              </Pressable>

              <Text style={[styles.avatarHint, { color: subCol }]}>
                JPEG, PNG veya WebP • En fazla 5 MB
              </Text>

              {pickedAvatar ? (
                <Pressable
                  onPress={handleCancelPhotoSelection}
                  disabled={isSaving}
                  hitSlop={8}
                  style={styles.cancelPhotoBtn}>
                  <Text style={styles.cancelPhotoText}>Seçimi İptal Et</Text>
                </Pressable>
              ) : (
                previewAvatarUri && (
                  <Pressable
                    onPress={handleRemoveExistingAvatar}
                    disabled={isSaving}
                    hitSlop={8}
                    style={styles.cancelPhotoBtn}>
                    <Text style={styles.cancelPhotoText}>Fotoğrafı Kaldır</Text>
                  </Pressable>
                )
              )}
            </View>

            {/* Form Card */}
            <View
              style={[
                styles.formCard,
                { backgroundColor: cardBg, borderColor: borderCol },
              ]}>
              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              )}

              {/* Görünen Ad */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: textCol }]}>Görünen Ad</Text>
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Anime Sever"
                  placeholderTextColor={subCol}
                  maxLength={40}
                  editable={!isSaving}
                  style={[
                    styles.input,
                    { backgroundColor: inputBg, borderColor: borderCol, color: textCol },
                  ]}
                />
              </View>

              {/* Kullanıcı Adı */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: textCol }]}>Kullanıcı Adı</Text>
                <TextInput
                  value={username}
                  onChangeText={setUsername}
                  placeholder="anime_master"
                  placeholderTextColor={subCol}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={24}
                  editable={!isSaving}
                  style={[
                    styles.input,
                    { backgroundColor: inputBg, borderColor: borderCol, color: textCol },
                  ]}
                />
                <Text style={[styles.fieldHint, { color: subCol }]}>
                  3-24 karakter; boşluksuz küçük harf (a-z), rakam ve _ kullanın.
                </Text>
              </View>

              {/* E-posta (Salt Okunur) */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: textCol }]}>E-posta</Text>
                <TextInput
                  value={user?.email ?? ''}
                  editable={false}
                  style={[
                    styles.input,
                    styles.readOnlyInput,
                    { backgroundColor: inputBg, borderColor: borderCol, color: subCol },
                  ]}
                />
              </View>

              {/* Actions */}
              <View style={styles.actionsColumn}>
                <Pressable
                  onPress={handleSave}
                  disabled={isSaving}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    isSaving && styles.disabledBtn,
                    pressed && styles.pressed,
                  ]}>
                  {isSaving ? (
                    <View style={styles.savingRow}>
                      <ActivityIndicator size="small" color="#18181B" />
                      <Text style={styles.primaryBtnText}>
                        {saveStatus || 'Kaydediliyor...'}
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles.primaryBtnText}>Değişiklikleri Kaydet</Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={onClose}
                  disabled={isSaving}
                  style={({ pressed }) => [
                    styles.secondaryBtn,
                    { backgroundColor: inputBg, borderColor: borderCol },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.secondaryBtnText, { color: textCol }]}>
                    İptal
                  </Text>
                </Pressable>
              </View>
            </View>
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
    paddingBottom: 36,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 20,
    gap: 8,
  },
  avatarTouchable: {
    position: 'relative',
  },
  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2.5,
    borderColor: '#FFBE1A',
  },
  avatarFallback: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2.5,
    borderColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFBE1A',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#121316',
  },
  editBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#18181B',
  },
  avatarHint: {
    fontSize: 12,
  },
  cancelPhotoBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  cancelPhotoText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#F87171',
  },
  formCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 14,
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
  readOnlyInput: {
    opacity: 0.7,
  },
  fieldHint: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  actionsColumn: {
    gap: 10,
    marginTop: 6,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#18181B',
  },
  savingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.8,
  },
});
