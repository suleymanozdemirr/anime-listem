import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getBottomBarInset } from '@/components/anime/CustomBottomBar';
import { useAnime } from '@/context/AnimeContext';
import { useAuth } from '@/context/AuthContext';
import { AuthModal, AuthModalMode } from '@/components/anime/AuthModal';
import { EditProfileModal } from '@/components/anime/EditProfileModal';
import { FriendsModal } from '@/components/anime/FriendsModal';
import { UserAvatar } from '@/components/anime/UserAvatar';
import { UsersIcon } from '@/components/icons/AppIcons';

interface ProfileViewProps {
  onBack?: () => void;
}

const MINUTES_PER_EPISODE = 24;

export const ProfileView: React.FC<ProfileViewProps> = ({ onBack }) => {
  const { stats, isDarkMode } = useAnime();
  const { user, profile, isLoading: isAuthLoading, signOut } = useAuth();
  const insets = useSafeAreaInsets();

  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('register');
  const [editProfileVisible, setEditProfileVisible] = useState(false);
  const [friendsModalVisible, setFriendsModalVisible] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const cardBg = isDarkMode ? '#212225' : '#F9FAFB';
  const borderCol = isDarkMode ? '#2E3135' : '#E5E7EB';
  const secondaryBtnBg = isDarkMode ? '#2A2C32' : '#F4F4F5';
  const barBg = isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';

  const daysSpent =
    stats.episodesWatched > 0
      ? ((stats.episodesWatched * MINUTES_PER_EPISODE) / (60 * 24)).toFixed(1)
      : '0';

  const openAuthModal = (mode: AuthModalMode) => {
    setAuthModalMode(mode);
    setAuthModalVisible(true);
  };

  const handleOpenFriends = () => {
    if (!user) {
      Alert.alert(
        'Giriş Gerekli',
        'Arkadaşlar özelliğini kullanmak için giriş yapmalısınız.',
        [
          { text: 'Vazgeç', style: 'cancel' },
          { text: 'Giriş Yap', onPress: () => openAuthModal('login') },
        ]
      );
      return;
    }
    setFriendsModalVisible(true);
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  // Derive temporary display name from email if display_name & username are not set (never persisted automatically)
  const accountDisplayName =
    profile?.display_name?.trim() ||
    profile?.username?.trim() ||
    (user?.email ? user.email.split('@')[0] : 'Kullanıcı');

  const breakdownItems = [
    { label: 'İzleniyor', count: stats.watching, color: '#F59E0B' },
    { label: 'Tamamlandı', count: stats.completed, color: '#10B981' },
    { label: 'İzlenecek', count: stats.planToWatch, color: '#3B82F6' },
    { label: 'Beklemede', count: stats.onHold, color: '#8B5CF6' },
    { label: 'Bırakıldı', count: stats.dropped, color: '#EF4444' },
  ];

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        { paddingBottom: getBottomBarInset(insets.bottom) },
      ]}
      showsVerticalScrollIndicator={false}>
      {onBack && (
        <Pressable
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          onPress={onBack}>
          <Text style={[styles.backBtnText, { color: textColor }]}>← Listeye Dön</Text>
        </Pressable>
      )}

      {/* Profile Header Card */}
      {isAuthLoading ? (
        <View style={[styles.profileCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <ActivityIndicator size="small" color="#FFBE1A" />
          <Text style={[styles.userHandle, { color: subColor, marginBottom: 0 }]}>
            Profil yükleniyor...
          </Text>
        </View>
      ) : user ? (
        /* Authenticated Account Profile */
        <View style={[styles.accountCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <View style={styles.profileTopRow}>
            <UserAvatar size={64} borderColor="#FFBE1A" borderWidth={2} />

            <View style={styles.profileDetails}>
              <Text style={[styles.userName, { color: textColor }]} numberOfLines={1}>
                {accountDisplayName}
              </Text>
              {profile?.username && (
                <Text style={[styles.userHandle, { color: '#FFBE1A', fontWeight: '600' }]} numberOfLines={1}>
                  @{profile.username}
                </Text>
              )}
              {user.email && (
                <Text style={[styles.userHandle, { color: subColor }]} numberOfLines={1}>
                  {user.email}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.accountActionsRow}>
            <Pressable
              onPress={() => setEditProfileVisible(true)}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
              <Text style={styles.primaryBtnText}>Profili Düzenle</Text>
            </Pressable>

            <Pressable
              onPress={handleSignOut}
              disabled={isSigningOut}
              style={({ pressed }) => [
                styles.signOutBtn,
                { backgroundColor: secondaryBtnBg, borderColor: borderCol },
                pressed && styles.pressed,
              ]}>
              {isSigningOut ? (
                <ActivityIndicator size="small" color="#EF4444" />
              ) : (
                <Text style={styles.signOutText}>Çıkış Yap</Text>
              )}
            </Pressable>
          </View>
        </View>
      ) : (
        /* Guest Profile */
        <View style={[styles.guestCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <View style={styles.profileTopRow}>
            <UserAvatar size={64} borderColor="#FFBE1A" borderWidth={2} />
            <View style={styles.profileDetails}>
              <Text style={[styles.userName, { color: textColor }]}>
                Misafir Kullanıcı
              </Text>
              <Text style={[styles.guestTag, { color: subColor }]}>
                Uygulamayı şu anda misafir olarak kullanıyorsun.
              </Text>
            </View>
          </View>

          <Text style={[styles.guestBenefits, { color: subColor }]}>
            Hesap oluşturarak anime listeni bulutta güvenle saklayabilir ve farklı
            cihazlardan listene ulaşabilirsin.
          </Text>

          <View style={styles.guestActions}>
            <Pressable
              onPress={() => openAuthModal('register')}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}>
              <Text style={styles.primaryBtnText}>Hesap Oluştur</Text>
            </Pressable>

            <Pressable
              onPress={() => openAuthModal('login')}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: secondaryBtnBg, borderColor: borderCol },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.secondaryBtnText, { color: textColor }]}>
                Giriş Yap
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Friends Navigation Button */}
      <Pressable
        onPress={handleOpenFriends}
        style={({ pressed }) => [
          styles.friendsCardBtn,
          { backgroundColor: cardBg, borderColor: borderCol },
          pressed && styles.pressed,
        ]}>
        <View style={styles.friendsCardLeft}>
          <View style={[styles.friendsIconWrap, { backgroundColor: secondaryBtnBg }]}>
            <UsersIcon size={18} color="#FFBE1A" />
          </View>
          <View>
            <Text style={[styles.friendsCardTitle, { color: textColor }]}>
              Arkadaşlar
            </Text>
            <Text style={[styles.friendsCardSub, { color: subColor }]}>
              {user
                ? 'Arkadaşlarını gör, istekleri yönet ve listelerini incele'
                : 'Arkadaş eklemek ve listelerini görmek için giriş yap'}
            </Text>
          </View>
        </View>
        <Text style={[styles.friendsChevron, { color: subColor }]}>›</Text>
      </Pressable>

      {/* Dynamic Watch Statistics Grid */}
      <Text style={[styles.sectionHeading, { color: textColor }]}>İzleme İstatistikleri</Text>
      <View style={styles.statsGrid}>
        <View style={[styles.statBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.statValue, { color: '#F59E0B' }]}>{stats.total}</Text>
          <Text style={[styles.statLabel, { color: subColor }]}>Toplam Seri</Text>
        </View>

        <View style={[styles.statBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.statValue, { color: '#10B981' }]}>
            {stats.episodesWatched}
          </Text>
          <Text style={[styles.statLabel, { color: subColor }]}>Bölüm İzlendi</Text>
        </View>

        <View style={[styles.statBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.statValue, { color: '#3B82F6' }]}>{daysSpent}</Text>
          <Text style={[styles.statLabel, { color: subColor }]}>Gün Harcandı</Text>
        </View>

        <View style={[styles.statBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.statValue, { color: '#EC4899' }]}>
            {stats.meanScore > 0 ? stats.meanScore : '-'}
          </Text>
          <Text style={[styles.statLabel, { color: subColor }]}>Ortalama Puan</Text>
        </View>
      </View>

      {/* Dynamic Status Breakdown */}
      <View style={[styles.breakdownCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
        <Text style={[styles.breakdownTitle, { color: textColor }]}>Liste Dağılımı</Text>

        {breakdownItems.map((entry) => (
          <View key={entry.label} style={styles.breakdownItem}>
            <View style={styles.breakdownHeader}>
              <Text style={[styles.breakdownLabel, { color: textColor }]}>
                {entry.label}
              </Text>
              <Text style={[styles.breakdownCount, { color: entry.color }]}>
                {entry.count} seri
              </Text>
            </View>
            <View style={[styles.breakdownBarBg, { backgroundColor: barBg }]}>
              <View
                style={[
                  styles.breakdownBarFill,
                  {
                    width: `${stats.total > 0 ? (entry.count / stats.total) * 100 : 0}%`,
                    backgroundColor: entry.color,
                  },
                ]}
              />
            </View>
          </View>
        ))}
      </View>

      {/* Auth Modal (Register / Login) */}
      <AuthModal
        visible={authModalVisible}
        initialMode={authModalMode}
        onClose={() => setAuthModalVisible(false)}
      />

      {/* Edit Profile Modal (Authenticated only) */}
      <EditProfileModal
        visible={editProfileVisible}
        onClose={() => setEditProfileVisible(false)}
      />

      {/* Friends Modal */}
      <FriendsModal
        visible={friendsModalVisible}
        onClose={() => setFriendsModalVisible(false)}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 110,
    gap: 14,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  guestCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  accountCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#FFBE1A',
  },
  avatarFallback: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFBE1A',
  },
  profileDetails: {
    flex: 1,
    gap: 3,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
  },
  userHandle: {
    fontSize: 13,
  },
  guestTag: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  guestBenefits: {
    fontSize: 13,
    lineHeight: 18,
  },
  guestActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  primaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFBE1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#18181B',
  },
  secondaryBtn: {
    flex: 1,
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
  accountActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  signOutBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#EF4444',
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statBox: {
    width: '48%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 22,
    fontWeight: '900',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  breakdownCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  breakdownTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  breakdownItem: {
    gap: 4,
  },
  breakdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakdownLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  breakdownCount: {
    fontSize: 12,
    fontWeight: '700',
  },
  breakdownBarBg: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  breakdownBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(156, 163, 175, 0.15)',
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  friendsCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
  },
  friendsCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  friendsIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  friendsCardTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  friendsCardSub: {
    fontSize: 12,
    marginTop: 2,
  },
  friendsChevron: {
    fontSize: 22,
    fontWeight: '600',
    marginLeft: 4,
  },
  pressed: {
    opacity: 0.75,
  },
});
