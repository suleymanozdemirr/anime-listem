import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnime } from '@/context/AnimeContext';
import {
  DockHomeIcon,
  DockSearchIcon,
  DockHeartIcon,
  DockProfileIcon,
} from '@/components/icons/AppIcons';

export type NavTabId = 'home' | 'search' | 'favorites' | 'profile';

/** Modular feature flag: set to `true` to re-enable the Search tab in the bottom bar. */
export const ENABLE_SEARCH_TAB = false;

interface CustomBottomBarProps {
  currentTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  listCount?: number;
}

interface RightTabDef {
  id: Exclude<NavTabId, 'home'>;
  accessibilityLabel: string;
  renderIcon: (isActive: boolean, color: string) => React.ReactNode;
}

const ALL_RIGHT_TABS: RightTabDef[] = [
  {
    id: 'search',
    accessibilityLabel: 'Arama',
    renderIcon: (isActive, color) => (
      <DockSearchIcon size={23} color={color} filled={isActive} />
    ),
  },
  {
    id: 'favorites',
    accessibilityLabel: 'Favoriler',
    renderIcon: (isActive, color) => (
      <DockHeartIcon size={23} color={color} filled={isActive} />
    ),
  },
  {
    id: 'profile',
    accessibilityLabel: 'Profil',
    renderIcon: (isActive, color) => (
      <DockProfileIcon size={23} color={color} filled={isActive} />
    ),
  },
];

const RIGHT_TABS = ALL_RIGHT_TABS.filter(
  (tab) => ENABLE_SEARCH_TAB || tab.id !== 'search'
);

const ACCENT_YELLOW = '#FFD000';
const ACTIVE_DARK = '#0B0B0E';

/** Animated right-pill tab button (Active -> Canary Yellow Circle + Dark Filled Icon) */
const RightTabBtn: React.FC<{
  tab: RightTabDef;
  isActive: boolean;
  isDarkMode: boolean;
  badgeCount?: number;
  onPress: () => void;
}> = ({ tab, isActive, isDarkMode, badgeCount = 0, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, {
        toValue: 0.86,
        duration: 65,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 4,
        tension: 240,
        useNativeDriver: true,
      }),
    ]).start();
    onPress();
  };

  const inactiveColor = isDarkMode ? '#A1A1AA' : '#5F636E';
  const iconColor = isActive ? ACTIVE_DARK : inactiveColor;
  const isFavorites = tab.id === 'favorites';

  return (
    <Pressable
      onPress={handlePress}
      style={styles.rightTabSlot}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={tab.accessibilityLabel}
      accessibilityState={{ selected: isActive }}>
      <Animated.View
        style={[
          styles.circleBtn,
          isActive && styles.activeYellowCircle,
          { transform: [{ scale }] },
        ]}>
        {tab.renderIcon(isActive, iconColor)}

        {/* High-contrast list counter badge on Favori */}
        {isFavorites && badgeCount > 0 && (
          <View
            style={[
              styles.badge,
              isActive ? styles.badgeOnYellow : styles.badgeOnNeutral,
              { borderColor: isActive ? ACCENT_YELLOW : isDarkMode ? '#1E2026' : '#F3F3F5' },
            ]}>
            <Text
              style={[
                styles.badgeText,
                { color: isActive ? ACCENT_YELLOW : ACTIVE_DARK },
              ]}>
              {badgeCount > 99 ? '99+' : badgeCount}
            </Text>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
};

export const CustomBottomBar: React.FC<CustomBottomBarProps> = ({
  currentTab,
  onSelectTab,
  listCount = 0,
}) => {
  const { isDarkMode } = useAnime();
  const insets = useSafeAreaInsets();
  const homeScale = useRef(new Animated.Value(1)).current;

  const isHomeActive = currentTab === 'home';

  const handleHomePress = () => {
    Animated.sequence([
      Animated.timing(homeScale, {
        toValue: 0.86,
        duration: 65,
        useNativeDriver: true,
      }),
      Animated.spring(homeScale, {
        toValue: 1,
        friction: 4,
        tension: 240,
        useNativeDriver: true,
      }),
    ]).start();
    onSelectTab('home');
  };

  // Surface colors matching the screenshot's soft gray floating capsules (with dark-mode parity)
  const shellBg = isDarkMode ? '#1E2026' : '#F3F3F5';
  const shellBorder = isDarkMode ? '#2E313A' : '#E7E7EC';

  // Left Home circle colors: Solid Black (#0B0B0E) with White icon when active (Light Mode)
  const homeCircleBg = isHomeActive
    ? isDarkMode
      ? '#FFFFFF'
      : ACTIVE_DARK
    : isDarkMode
      ? '#282B33'
      : '#E7E7EC';

  const homeIconColor = isHomeActive
    ? isDarkMode
      ? ACTIVE_DARK
      : '#FFFFFF'
    : isDarkMode
      ? '#A1A1AA'
      : '#5F636E';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 12) + 8 }]}>
      <View pointerEvents="box-none" style={styles.dockRow}>
        {/* Left Standalone Circular Pill — Home */}
        <Pressable
          onPress={handleHomePress}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Ana Sayfa"
          accessibilityState={{ selected: isHomeActive }}
          style={[
            styles.leftShell,
            { backgroundColor: shellBg, borderColor: shellBorder },
          ]}>
          <Animated.View
            style={[
              styles.circleBtn,
              { backgroundColor: homeCircleBg, transform: [{ scale: homeScale }] },
            ]}>
            <DockHomeIcon
              size={23}
              color={homeIconColor}
              filled={isHomeActive}
              cutoutColor={homeCircleBg}
            />
          </Animated.View>
        </Pressable>

        {/* Right Floating Pill — Favori, Profil (and Search when enabled) */}
        <View
          style={[
            styles.rightPill,
            {
              backgroundColor: shellBg,
              borderColor: shellBorder,
              width: ENABLE_SEARCH_TAB ? 216 : 152,
            },
          ]}>
          {RIGHT_TABS.map((tab) => (
            <RightTabBtn
              key={tab.id}
              tab={tab}
              isActive={currentTab === tab.id}
              isDarkMode={isDarkMode}
              badgeCount={listCount}
              onPress={() => onSelectTab(tab.id)}
            />
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  dockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 16,
  },
  leftShell: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 10,
  },
  rightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 66,
    width: 216,
    borderRadius: 33,
    borderWidth: 1,
    paddingHorizontal: 6,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 10,
  },
  rightTabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeYellowCircle: {
    backgroundColor: ACCENT_YELLOW,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3.5,
    borderWidth: 1.5,
  },
  badgeOnNeutral: {
    backgroundColor: ACCENT_YELLOW,
  },
  badgeOnYellow: {
    backgroundColor: ACTIVE_DARK,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
});
