import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAnime } from '@/context/AnimeContext';
import { getBottomBarInset } from '@/components/anime/CustomBottomBar';
import { CheckIcon, StarIcon } from '@/components/icons/AppIcons';
import {
  ScheduleAnimeEntry,
  ScheduleDayFilter,
  tenraiApi,
} from '@/services/tenraiApi';
import type { AnimeItem } from '@/types/anime';

interface ScheduleViewProps {
  onSelectAnime?: (anime: AnimeItem) => void;
  ListHeaderComponent?: React.ReactElement | (() => React.ReactElement) | null;
}

const DAYS: { id: ScheduleDayFilter; label: string; short: string }[] = [
  { id: 'monday', label: 'Pazartesi', short: 'Pzt' },
  { id: 'tuesday', label: 'Salı', short: 'Sal' },
  { id: 'wednesday', label: 'Çarşamba', short: 'Çar' },
  { id: 'thursday', label: 'Perşembe', short: 'Per' },
  { id: 'friday', label: 'Cuma', short: 'Cum' },
  { id: 'saturday', label: 'Cumartesi', short: 'Cmt' },
  { id: 'sunday', label: 'Pazar', short: 'Paz' },
];

function getTodayScheduleDay(): ScheduleDayFilter {
  const jsDay = new Date().getDay(); // 0=Sun, 1=Mon, ...
  const map: ScheduleDayFilter[] = [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ];
  return map[jsDay] ?? 'monday';
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  onSelectAnime,
  ListHeaderComponent,
}) => {
  const { isDarkMode, isInMyList, getAnimeFromList } = useAnime();
  const insets = useSafeAreaInsets();
  const bottomPadding = getBottomBarInset(insets.bottom);

  const [selectedDay, setSelectedDay] = useState<ScheduleDayFilter>(
    getTodayScheduleDay
  );
  const [entries, setEntries] = useState<ScheduleAnimeEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const cardBg = isDarkMode ? '#212225' : '#F9FAFB';
  const surfaceBg = isDarkMode ? '#1E2026' : '#F4F4F5';
  const borderCol = isDarkMode ? '#2E3135' : '#E5E7EB';

  const loadSchedule = useCallback(
    async (day: ScheduleDayFilter, asRefresh = false) => {
      if (asRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setErrorMsg(null);
      try {
        const data = await tenraiApi.getLocalScheduleForDay(day);
        setEntries(data);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Yayın akışı alınamadı.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadSchedule(selectedDay, false);
  }, [selectedDay, loadSchedule]);

  // Put items in user's list first
  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => {
      const aIn = isInMyList(a.anime.id) ? 1 : 0;
      const bIn = isInMyList(b.anime.id) ? 1 : 0;
      return bIn - aIn;
    });
  }, [entries, isInMyList]);

  const keyExtractor = useCallback(
    (entry: ScheduleAnimeEntry) => entry.anime.id,
    []
  );

  const renderHeader = useCallback(() => (
    <View>
      {typeof ListHeaderComponent === 'function'
        ? ListHeaderComponent()
        : ListHeaderComponent}

      <View style={styles.sectionHeader}>
        <Text style={[styles.mainTitle, { color: textColor }]}>Yayın Takvimi</Text>
        <Text style={[styles.mainSubtitle, { color: subColor }]}>
          Günlere göre Tenrai yayın akışı
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.daysRow}>
        {DAYS.map((day) => {
          const isActive = selectedDay === day.id;
          return (
            <Pressable
              key={day.id}
              onPress={() => setSelectedDay(day.id)}
              style={({ pressed }) => [
                styles.dayChip,
                isActive
                  ? styles.dayChipActive
                  : { backgroundColor: surfaceBg, borderColor: borderCol },
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.dayChipText,
                  isActive ? styles.dayChipTextActive : { color: subColor },
                ]}>
                {day.short}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  ), [ListHeaderComponent, borderCol, selectedDay, subColor, surfaceBg, textColor]);

  const renderItem = useCallback(({ item }: { item: ScheduleAnimeEntry }) => {
    const inList = isInMyList(item.anime.id);
    const displayAnime = inList
      ? getAnimeFromList(item.anime.id) || item.anime
      : item.anime;

    return (
      <Pressable
        onPress={() => onSelectAnime?.(displayAnime)}
        style={({ pressed }) => [
          styles.showCard,
          {
            backgroundColor: cardBg,
            borderColor: inList ? 'rgba(255, 190, 26, 0.45)' : borderCol,
          },
          pressed && styles.pressed,
        ]}>
        <View
          style={[
            styles.posterWrap,
            { backgroundColor: surfaceBg, borderColor: borderCol },
          ]}>
          {displayAnime.image ? (
            <Image
              source={{ uri: displayAnime.image }}
              style={styles.showImage}
              contentFit="cover"
            />
          ) : (
            <Text style={[styles.posterFallback, { color: subColor }]}>
              {displayAnime.title.slice(0, 2).toUpperCase()}
            </Text>
          )}
        </View>

        <View style={styles.showInfo}>
          <View style={styles.titleRow}>
            <Text
              style={[styles.showTitle, { color: textColor }]}
              numberOfLines={2}>
              {displayAnime.title}
            </Text>
            {inList && (
              <View style={styles.inListBadge}>
                <CheckIcon size={10} color="#18181B" />
                <Text style={styles.inListBadgeText}>Listende</Text>
              </View>
            )}
          </View>

          <Text style={styles.showTime} numberOfLines={1}>
            {item.localTime || item.broadcastTime || 'Saat belirtilmedi'}
          </Text>

          <View style={styles.scoreRow}>
            <StarIcon size={12} color="#FFBE1A" />
            <Text style={[styles.scoreText, { color: subColor }]}>
              {displayAnime.score > 0 ? displayAnime.score.toFixed(2) : '—'} •{' '}
              {displayAnime.format}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  }, [borderCol, cardBg, getAnimeFromList, isInMyList, onSelectAnime, subColor, surfaceBg, textColor]);

  return (
    <FlatList
      data={isLoading || errorMsg ? [] : sortedEntries}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      ListHeaderComponent={renderHeader}
      contentContainerStyle={[styles.container, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
      initialNumToRender={8}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => loadSchedule(selectedDay, true)}
          tintColor="#FFBE1A"
          colors={['#FFBE1A']}
        />
      }
      ListEmptyComponent={
        isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color="#FFBE1A" />
            <Text style={[styles.stateSub, { color: subColor }]}>
              Yayın akışı yükleniyor...
            </Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.centerState}>
            <Text style={[styles.stateTitle, { color: textColor }]}>
              Yayın akışı alınamadı
            </Text>
            <Text style={[styles.stateSub, { color: subColor }]}>
              {errorMsg}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
              onPress={() => loadSchedule(selectedDay, false)}>
              <Text style={styles.retryBtnText}>Tekrar Dene</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.centerState}>
            <Text style={[styles.stateTitle, { color: textColor }]}>
              Yayın Bulunamadı
            </Text>
            <Text style={[styles.stateSub, { color: subColor }]}>
              Bu gün için kayıtlı yayın akışı bulunmuyor.
            </Text>
          </View>
        )
      }
    />
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  sectionHeader: {
    paddingTop: 6,
    paddingBottom: 10,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
  },
  mainSubtitle: {
    fontSize: 12.5,
    marginTop: 2,
  },
  daysRow: {
    gap: 8,
    paddingBottom: 14,
  },
  dayChip: {
    paddingHorizontal: 14,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipActive: {
    backgroundColor: '#FFBE1A',
    borderColor: '#FFBE1A',
  },
  dayChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  dayChipTextActive: {
    color: '#18181B',
    fontWeight: '800',
  },
  showCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  posterWrap: {
    width: 54,
    height: 76,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  showImage: {
    width: '100%',
    height: '100%',
  },
  posterFallback: {
    fontSize: 13,
    fontWeight: '800',
  },
  showInfo: {
    flex: 1,
    gap: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  showTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 19,
  },
  inListBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  inListBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#18181B',
  },
  showTime: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreText: {
    fontSize: 12,
    fontWeight: '500',
  },
  centerState: {
    paddingVertical: 56,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  stateSub: {
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 18,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  retryBtnText: {
    color: '#18181B',
    fontWeight: '800',
    fontSize: 13.5,
  },
  pressed: {
    opacity: 0.78,
  },
});
