import React, { useState, memo } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { AnimeItem } from '@/types/anime';
import { useAnime } from '@/context/AnimeContext';
import {
  StarIcon,
  HeartIcon,
  PlusIcon,
  EditListIcon,
} from '@/components/icons/AppIcons';

interface AnimeListRowProps {
  anime: AnimeItem;
  onPress: (anime: AnimeItem) => void;
}

const STATUS_META: Record<
  AnimeItem['status'],
  { label: string; barColor: string }
> = {
  watching: { label: 'İzleniyor', barColor: '#22C55E' },
  completed: { label: 'Tamamlandı', barColor: '#3B82F6' },
  on_hold: { label: 'Beklemede', barColor: '#F59E0B' },
  dropped: { label: 'Bırakıldı', barColor: '#EF4444' },
  plan_to_watch: { label: 'İzlenecek', barColor: '#71717A' },
};

const AnimeListRowComponent: React.FC<AnimeListRowProps> = ({ anime, onPress }) => {
  const { isDarkMode, getAnimeFromList, incrementWatched, toggleFavorite } = useAnime();
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);

  const item = getAnimeFromList(anime.id) || anime;
  const statusInfo = STATUS_META[item.status] || STATUS_META.watching;

  const progressPercent =
    item.episodes > 0
      ? Math.min(100, Math.round((item.watchedEpisodes / item.episodes) * 100))
      : item.watchedEpisodes > 0
        ? 45
        : 0;

  const canIncrement =
    item.episodes === 0 || item.watchedEpisodes < item.episodes;

  const displayScore =
    item.myScore && item.myScore > 0
      ? item.myScore
      : item.score > 0
        ? Number(item.score.toFixed(1))
        : '—';
  const totalEpText = item.episodes > 0 ? `${item.episodes}` : '??';
  const yearPart = item.year > 0 ? ` · ${item.year}` : '';
  const seasonPart = item.season ? ` ${item.season}` : '';
  const metaLeft = `${item.format}${yearPart}${seasonPart}`;
  const statusRight = item.airing ? 'Yayında' : statusInfo.label;

  const rowBg = isDarkMode ? '#121316' : '#FFFFFF';
  const dividerCol = isDarkMode ? '#22242A' : '#ECEEF2';
  const titleColor = isDarkMode ? '#F4F4F5' : '#18181B';
  const subColor = isDarkMode ? '#9CA3AF' : '#6B7280';
  const trackColor = isDarkMode ? '#272930' : '#E5E7EB';
  const actionBorder = isDarkMode ? '#2E3138' : '#D4D4D8';
  const actionBg = isDarkMode ? '#181A1F' : '#FAFAFA';
  const placeholderBg = isDarkMode ? '#1E2026' : '#F4F4F5';

  return (
    <Pressable
      onPress={() => onPress(item)}
      style={({ pressed }) => [
        styles.rowContainer,
        { backgroundColor: rowBg, borderBottomColor: dividerCol },
        pressed && styles.rowPressed,
      ]}>
      {/* Left: Portrait Poster with loading & error placeholder */}
      <View style={[styles.posterWrapper, { backgroundColor: placeholderBg }]}>
        {!imageFailed && item.image ? (
          <>
            <Image
              source={item.image}
              style={styles.posterImage}
              contentFit="cover"
              transition={200}
              onLoadEnd={() => setImageLoading(false)}
              onError={() => {
                setImageFailed(true);
                setImageLoading(false);
              }}
            />
            {imageLoading && (
              <View style={[styles.loadingOverlay, { backgroundColor: placeholderBg }]}>
                <ActivityIndicator size="small" color={subColor} />
              </View>
            )}
          </>
        ) : (
          <View style={styles.placeholderBox}>
            <Text style={[styles.placeholderInitials, { color: subColor }]}>
              {item.title.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      {/* Middle: Title, Metadata, Progress Bar, Score & Episodes */}
      <View style={styles.middleContent}>
        <Text style={[styles.title, { color: titleColor }]} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: subColor }]} numberOfLines={1}>
            {metaLeft}
          </Text>
          <Text style={[styles.statusText, { color: subColor }]} numberOfLines={1}>
            {statusRight}
          </Text>
        </View>

        {/* Horizontal Progress Bar */}
        <View style={[styles.progressTrack, { backgroundColor: trackColor }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${progressPercent}%`,
                backgroundColor: statusInfo.barColor,
              },
            ]}
          />
        </View>

        {/* Bottom Stats: Star Score + Favorite Toggle & Episode Ratio */}
        <View style={styles.bottomRow}>
          <View style={styles.scoreGroup}>
            <StarIcon size={13} color={isDarkMode ? '#F4F4F5' : '#18181B'} />
            <Text style={[styles.scoreText, { color: titleColor }]}>
              {displayScore}
            </Text>
            <Pressable
              onPress={() => toggleFavorite(item.id)}
              hitSlop={8}
              style={styles.favInlineBtn}
              accessibilityRole="button"
              accessibilityLabel={
                item.isFavorite ? 'Favorilerden çıkar' : 'Favorilere ekle'
              }>
              <HeartIcon
                size={13}
                color={item.isFavorite ? '#EF4444' : subColor}
                filled={item.isFavorite}
              />
            </Pressable>
          </View>

          <Text style={[styles.episodeText, { color: titleColor }]}>
            <Text style={styles.episodeWatched}>{item.watchedEpisodes}</Text>
            <Text style={{ color: subColor }}> / {totalEpText} bölüm</Text>
          </Text>
        </View>
      </View>

      {/* Right: Edit Button & Quick +1 Episode Button */}
      <View style={styles.actionsColumn}>
        <Pressable
          onPress={() => onPress(item)}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={`${item.title} düzenle`}
          style={({ pressed }) => [
            styles.actionBtn,
            { borderColor: actionBorder, backgroundColor: actionBg },
            pressed && styles.btnPressed,
          ]}>
          <EditListIcon size={16} color={subColor} />
        </Pressable>

        {canIncrement && (
          <Pressable
            onPress={() => incrementWatched(item.id)}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`${item.title} izlenen bölümü artır`}
            style={({ pressed }) => [
              styles.actionBtn,
              { borderColor: actionBorder, backgroundColor: actionBg },
              pressed && styles.btnPressed,
            ]}>
            <PlusIcon size={17} color={titleColor} />
          </Pressable>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowPressed: {
    opacity: 0.85,
  },
  posterWrapper: {
    width: 68,
    height: 98,
    borderRadius: 5,
    overflow: 'hidden',
  },
  posterImage: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderInitials: {
    fontSize: 16,
    fontWeight: '800',
  },
  middleContent: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '500',
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  scoreGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreText: {
    fontSize: 13,
    fontWeight: '700',
  },
  favInlineBtn: {
    marginLeft: 6,
    padding: 2,
  },
  episodeText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  episodeWatched: {
    fontWeight: '800',
  },
  actionsColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.94 }],
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export const AnimeListRow = memo(AnimeListRowComponent);
