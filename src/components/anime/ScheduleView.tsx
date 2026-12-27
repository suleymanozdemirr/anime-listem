import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { useAnime } from '@/context/AnimeContext';
import { StarIcon } from '@/components/icons/AppIcons';
import { tenraiApi, TenraiAnimeItem } from '@/services/tenraiApi';

interface DayGroup {
  dayName: string;
  items: TenraiAnimeItem[];
}

const DAY_TRANSLATIONS: Record<string, string> = {
  mondays: 'Pazartesi',
  tuesdays: 'Salı',
  wednesdays: 'Çarşamba',
  thursdays: 'Perşembe',
  fridays: 'Cuma',
  saturdays: 'Cumartesi',
  sundays: 'Pazar',
};

export const ScheduleView: React.FC = () => {
  const { isDarkMode } = useAnime();
  const [scheduleGroups, setScheduleGroups] = useState<DayGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const textColor = isDarkMode ? '#FFFFFF' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const cardBg = isDarkMode ? '#212225' : '#F9FAFB';
  const borderCol = isDarkMode ? '#2E3135' : '#E5E7EB';

  const loadSchedule = async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const data = await tenraiApi.getSchedules();

      // Group by broadcast day
      const groupsMap = new Map<string, TenraiAnimeItem[]>();

      data.forEach((item) => {
        const rawDay = (item.broadcast?.day || 'Other').toLowerCase().trim();
        const localizedDay = DAY_TRANSLATIONS[rawDay] || 'Diğer Günler';

        if (!groupsMap.has(localizedDay)) {
          groupsMap.set(localizedDay, []);
        }
        groupsMap.get(localizedDay)!.push(item);
      });

      const result: DayGroup[] = [];
      groupsMap.forEach((items, dayName) => {
        result.push({ dayName, items });
      });

      setScheduleGroups(result);
    } catch (err) {
      console.error('[ScheduleView] Error loading schedule:', err);
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSchedule();
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.mainTitle, { color: textColor }]}>Yayın Takvimi</Text>
          <Text style={[styles.mainSubtitle, { color: subColor }]}>
            Tenrai API canlı haftalık anime yayın akışı
          </Text>
        </View>
        <Pressable
          style={({ pressed }) => [
            styles.refreshBtn,
            { backgroundColor: isDarkMode ? '#27272A' : '#F4F4F5' },
            pressed && { opacity: 0.7 },
          ]}
          onPress={loadSchedule}>
          <Text style={[styles.refreshText, { color: textColor }]}>Yenile</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#FFBE1A" />
          <Text style={[styles.loaderText, { color: subColor }]}>
            Yayın akışı Tenrai API'den yükleniyor...
          </Text>
        </View>
      ) : hasError ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorEmoji}>⚠️</Text>
          <Text style={[styles.errorTitle, { color: textColor }]}>Yayın akışı alınamadı</Text>
          <Pressable style={styles.retryBtn} onPress={loadSchedule}>
            <Text style={styles.retryBtnText}>Tekrar Dene</Text>
          </Pressable>
        </View>
      ) : (
        scheduleGroups.map((group) => (
          <View key={group.dayName} style={styles.section}>
            <Text style={styles.dayTitle}>{group.dayName}</Text>
            {group.items.map((item) => {
              const poster =
                item.images?.webp?.image_url ||
                item.images?.jpg?.image_url ||
                'https://cdn.myanimelist.net/images/anime/1199/140683.jpg';

              const timeStr = item.broadcast?.time || 'Saat belirtilmedi';

              return (
                <View
                  key={item.mal_id}
                  style={[styles.showCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                  <Image source={poster} style={styles.showImage} contentFit="cover" />
                  <View style={styles.showInfo}>
                    <Text style={[styles.showTitle, { color: textColor }]} numberOfLines={1}>
                      {item.title_english || item.title}
                    </Text>
                    <Text style={[styles.showEpisode, { color: '#F59E0B' }]}>
                      {item.broadcast?.string || timeStr}
                    </Text>
                    <View style={styles.scoreRow}>
                      <StarIcon size={12} color="#FFBE1A" />
                      <Text style={[styles.scoreText, { color: subColor }]}>
                        {item.score ? item.score.toFixed(2) : 'N/A'} • {item.type || 'TV'}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '800',
  },
  mainSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  refreshBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  refreshText: {
    fontSize: 12,
    fontWeight: '600',
  },
  loaderContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 13,
  },
  errorContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 8,
  },
  errorEmoji: {
    fontSize: 32,
  },
  errorTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  retryBtn: {
    backgroundColor: '#FFBE1A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  retryBtnText: {
    color: '#18181B',
    fontWeight: '700',
    fontSize: 13,
  },
  section: {
    marginBottom: 18,
  },
  dayTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F59E0B',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  showCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  showImage: {
    width: 50,
    height: 70,
    borderRadius: 8,
  },
  showInfo: {
    flex: 1,
  },
  showTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  showEpisode: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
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
});
