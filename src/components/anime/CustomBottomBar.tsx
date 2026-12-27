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

export const BOTTOM_BAR_HEIGHT = 52;

/** Computes safe bottom padding so scrollable content is never hidden behind the floating bar. */
export const getBottomBarInset = (bottomInset: number): number =>
  BOTTOM_BAR_HEIGHT + Math.max(bottomInset, 10) + 18;

interface CustomBottomBarProps {
  currentTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  listCount?: number;
}

interface TabDef {
  id: NavTabId;
  accessibilityLabel: string;
  renderIcon: (isActive: boolean, color: string, cutoutColor: string) => React.ReactNode;
}

const ALL_TABS: TabDef[] = [
  {
    id: 'home',
    accessibilityLabel: 'Ana Sayfa',
    renderIcon: (isActive, color, cutoutColor) => (
      <DockHomeIcon size={21} color={color} filled={isActive} cutoutColor={cutoutColor} />
    ),
  },
  {
    id: 'search',
    accessibilityLabel: 'Arama',
    renderIcon: (isActive, color) => (
      <DockSearchIcon size={21} color={color} filled={isActive} />
    ),
  },
  {
    id: 'favorites',
    accessibilityLabel: 'Favoriler',
    renderIcon: (isActive, color) => (
      <DockHeartIcon size={21} color={color} filled={isActive} />
    ),
  },
  {
    id: 'profile',
    accessibilityLabel: 'Profil',
    renderIcon: (isActive, color) => (
      <DockProfileIcon size={21} color={color} filled={isActive} />
    ),
  },
];

const VISIBLE_TABS = ALL_TABS.filter(
  (tab) => ENABLE_SEARCH_TAB || tab.id !== 'search'
);

const ACCENT_YELLOW = '#FFD000';
const ACTIVE_DARK = '#0B0B0E';

const TabBtn: React.FC<{
  tab: TabDef;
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
  const cutoutColor = isActive ? ACCENT_YELLOW : isDarkMode ? '#1E2026' : '#F3F3F5';
  const isFavorites = tab.id === 'favorites';

  return (
    <Pressable
      onPress={handlePress}
      style={styles.tabSlot}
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
        {tab.renderIcon(isActive, iconColor, cutoutColor)}

        {isFavorites && badgeCount > 0 && (
          <View
            style={[
              styles.badge,
              isActive ? styles.badgeOnYellow : styles.badgeOnNeutral,
              {
                borderColor: isActive
                  ? ACCENT_YELLOW
                  : isDarkMode
                    ? '#1E2026'
                    : '#F3F3F5',
              },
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

  const shellBg = isDarkMode ? '#1E2026' : '#F3F3F5';
  const shellBorder = isDarkMode ? '#2E313A' : '#E7E7EC';

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(insets.bottom, 10) + 6 }]}>
      <View
        style={[
          styles.capsule,
          {
            backgroundColor: shellBg,
            borderColor: shellBorder,
            width: ENABLE_SEARCH_TAB ? 248 : 196,
          },
        ]}>
        {VISIBLE_TABS.map((tab) => (
          <TabBtn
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
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: BOTTOM_BAR_HEIGHT,
    borderRadius: BOTTOM_BAR_HEIGHT / 2,
    borderWidth: 1,
    paddingHorizontal: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 8,
  },
  tabSlot: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  activeYellowCircle: {
    backgroundColor: ACCENT_YELLOW,
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 15,
    height: 15,
    borderRadius: 7.5,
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
    fontSize: 8.5,
    fontWeight: '800',
  },
});
