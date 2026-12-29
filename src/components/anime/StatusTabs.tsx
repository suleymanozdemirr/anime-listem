import React, { useEffect, useRef } from 'react';
import { ScrollView, Text, StyleSheet, Pressable, View } from 'react-native';
import { useAnime } from '@/context/AnimeContext';
import { AnimeStatus } from '@/types/anime';

interface TabItem {
  id: AnimeStatus;
  label: string;
}

const TABS: TabItem[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'favorites', label: 'Favoriler' },
  { id: 'watching', label: 'İzleniyor' },
  { id: 'completed', label: 'Tamamlandı' },
  { id: 'plan_to_watch', label: 'İzlenecek' },
  { id: 'on_hold', label: 'Beklemede' },
  { id: 'dropped', label: 'Bırakıldı' },
];

export const StatusTabs: React.FC = () => {
  const { statusFilter, setStatusFilter, statusCounts, isDarkMode } = useAnime();
  const scrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const tabPositionsRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const x = tabPositionsRef.current[statusFilter];
    if (typeof x === 'number') {
      scrollRef.current?.scrollTo({ x: Math.max(0, x - 36), animated: true });
    }
  }, [statusFilter]);

  const barBg = isDarkMode ? '#181A1F' : '#FFFFFF';
  const borderCol = isDarkMode ? '#272930' : '#E5E7EB';
  const activeText = isDarkMode ? '#FFFFFF' : '#18181B';
  const inactiveText = isDarkMode ? '#8E929B' : '#71717A';
  const indicatorColor = isDarkMode ? '#FFFFFF' : '#18181B';

  return (
    <View style={[styles.wrapper, { backgroundColor: barBg, borderBottomColor: borderCol }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.container}>
        {TABS.map((tab) => {
          const isActive = statusFilter === tab.id;
          const count = statusCounts[tab.id] ?? 0;

          return (
            <Pressable
              key={tab.id}
              onLayout={(e) => {
                tabPositionsRef.current[tab.id] = e.nativeEvent.layout.x;
                if (isActive) {
                  scrollRef.current?.scrollTo({
                    x: Math.max(0, e.nativeEvent.layout.x - 36),
                    animated: false,
                  });
                }
              }}
              onPress={() => setStatusFilter(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`${tab.label} (${count})`}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.tabLabel,
                  { color: isActive ? activeText : inactiveText },
                  isActive && styles.tabLabelActive,
                ]}>
                {tab.label}
              </Text>
              {isActive && (
                <View style={[styles.activeIndicator, { backgroundColor: indicatorColor }]} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: 1,
  },
  container: {
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tabItem: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 10,
    right: 10,
    height: 3,
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  pressed: {
    opacity: 0.7,
  },
});
