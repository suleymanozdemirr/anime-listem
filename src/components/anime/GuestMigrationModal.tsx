import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useAnime } from '@/context/AnimeContext';

export const GuestMigrationModal: React.FC = () => {
  const {
    isDarkMode,
    isMigrationPromptVisible,
    pendingGuestCount,
    isMigratingGuestList,
    migrationMessage,
    migrateGuestListToAccount,
    dismissMigrationPrompt,
    clearMigrationMessage,
  } = useAnime();

  const cardBg = isDarkMode ? '#1C1E24' : '#FFFFFF';
  const borderCol = isDarkMode ? '#2E323C' : '#E5E7EB';
  const textCol = isDarkMode ? '#FFFFFF' : '#18181B';
  const subCol = isDarkMode ? '#A1A1AA' : '#71717A';
  const secondaryBg = isDarkMode ? '#272A33' : '#F4F4F5';

  // Show either migration prompt OR post-migration result feedback
  const isResultModal = !isMigrationPromptVisible && migrationMessage !== null;
  const visible = isMigrationPromptVisible || isResultModal;

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={
        isResultModal
          ? clearMigrationMessage
          : isMigratingGuestList
            ? undefined
            : dismissMigrationPrompt
      }>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          {isMigrationPromptVisible ? (
            <>
              <Text style={[styles.title, { color: textCol }]}>
                Misafir listen hazır!
              </Text>
              <Text style={[styles.desc, { color: subCol }]}>
                Misafir modunda eklediğin animeleri hesabına aktarabilirsin. Böylece
                farklı cihazlardan da listene erişebilirsin.
              </Text>
              <View style={[styles.countPill, { backgroundColor: secondaryBg }]}>
                <Text style={[styles.countText, { color: textCol }]}>
                  Aktarılabilecek anime sayısı: {pendingGuestCount}
                </Text>
              </View>

              {migrationMessage?.type === 'error' && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{migrationMessage.text}</Text>
                </View>
              )}

              <Pressable
                onPress={migrateGuestListToAccount}
                disabled={isMigratingGuestList}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  isMigratingGuestList && styles.disabledBtn,
                  pressed && styles.pressed,
                ]}>
                {isMigratingGuestList ? (
                  <ActivityIndicator size="small" color="#18181B" />
                ) : (
                  <Text style={styles.primaryBtnText}>Listeyi Hesabıma Aktar</Text>
                )}
              </Pressable>

              <Pressable
                onPress={dismissMigrationPrompt}
                disabled={isMigratingGuestList}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  { backgroundColor: secondaryBg },
                  pressed && styles.pressed,
                ]}>
                <Text style={[styles.secondaryBtnText, { color: textCol }]}>
                  Şimdilik Geç
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={[styles.title, { color: textCol }]}>
                {migrationMessage?.type === 'success'
                  ? 'Aktarım Tamamlandı'
                  : 'Aktarım Hatası'}
              </Text>
              <Text style={[styles.desc, { color: subCol }]}>
                {migrationMessage?.text}
              </Text>
              <Pressable
                onPress={clearMigrationMessage}
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
                <Text style={styles.primaryBtnText}>Tamam</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  countPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  countText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderRadius: 10,
    padding: 10,
  },
  errorText: {
    color: '#F87171',
    fontSize: 12.5,
    fontWeight: '600',
  },
  primaryBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#18181B',
  },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.82,
  },
});
