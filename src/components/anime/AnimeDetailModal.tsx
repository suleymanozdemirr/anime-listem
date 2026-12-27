import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
} from 'react-native';
import { Image } from 'expo-image';
import { AnimeItem } from '@/types/anime';
import { useAnime } from '@/context/AnimeContext';
import {
  CloseIcon,
  StarIcon,
  HeartIcon,
  PlusIcon,
  TrashIcon,
  CheckIcon,
} from '@/components/icons/AppIcons';

interface AnimeDetailModalProps {
  anime: AnimeItem | null;
  visible: boolean;
  onClose: () => void;
}

const STATUS_OPTIONS: { id: AnimeItem['status']; label: string }[] = [
  { id: 'watching', label: 'İzleniyor' },
  { id: 'completed', label: 'Tamamlandı' },
  { id: 'plan_to_watch', label: 'İzlenecek' },
  { id: 'on_hold', label: 'Beklemede' },
  { id: 'dropped', label: 'Bırakıldı' },
];

export const AnimeDetailModal: React.FC<AnimeDetailModalProps> = ({
  anime,
  visible,
  onClose,
}) => {
  const {
    isInMyList,
    getAnimeFromList,
    addToList,
    removeFromList,
    updateAnime,
    toggleFavorite,
    isDarkMode,
  } = useAnime();

  const [watched, setWatched] = useState(0);
  const [seasonNum, setSeasonNum] = useState<number>(1);
  const [status, setStatus] = useState<AnimeItem['status']>('watching');
  const [myScore, setMyScore] = useState<number>(0);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const inList = anime ? isInMyList(anime.id) : false;

  useEffect(() => {
    if (anime) {
      const existing = getAnimeFromList(anime.id);
      if (existing) {
        setWatched(existing.watchedEpisodes);
        setSeasonNum(existing.currentSeason ?? 1);
        setStatus(existing.status);
        setMyScore(existing.myScore ?? 0);
      } else {
        setWatched(anime.watchedEpisodes || 0);
        setSeasonNum(anime.currentSeason ?? 1);
        setStatus(anime.status || 'watching');
        setMyScore(anime.myScore ?? 0);
      }
      setSaveSuccessMsg(null);
    }
  }, [anime, getAnimeFromList]);

  if (!anime) return null;

  const bgModal = isDarkMode ? '#181A1E' : '#FFFFFF';
  const textColor = isDarkMode ? '#F4F4F5' : '#18181B';
  const subColor = isDarkMode ? '#A1A1AA' : '#71717A';
  const elementBg = isDarkMode ? '#24272D' : '#F4F4F5';
  const borderCol = isDarkMode ? '#33373E' : '#E4E4E7';

  // Handle Stepper
  const handleIncrement = () => {
    const hasTotal = anime.episodes > 0;
    const next = hasTotal ? Math.min(anime.episodes, watched + 1) : watched + 1;
    setWatched(next);
    const newStatus = hasTotal && next >= anime.episodes ? 'completed' : status;
    setStatus(newStatus);

    if (inList) {
      updateAnime(anime.id, { watchedEpisodes: next, status: newStatus });
    }
  };

  const handleDecrement = () => {
    const next = Math.max(0, watched - 1);
    setWatched(next);
    const newStatus =
      status === 'completed' && anime.episodes > 0 && next < anime.episodes
        ? 'watching'
        : status;
    setStatus(newStatus);

    if (inList) {
      updateAnime(anime.id, { watchedEpisodes: next, status: newStatus });
    }
  };

  const handleSeasonChange = (delta: number) => {
    const nextSeason = Math.max(1, seasonNum + delta);
    setSeasonNum(nextSeason);
    if (inList) {
      updateAnime(anime.id, { currentSeason: nextSeason });
    }
  };

  // Status button press
  const handleStatusChange = (newStatus: AnimeItem['status']) => {
    setStatus(newStatus);

    let nextWatched = watched;
    if (newStatus === 'completed' && anime.episodes > 0) {
      nextWatched = anime.episodes;
      setWatched(nextWatched);
    }

    // If already in list, update it; if not in list, add it to "Listem"!
    if (inList) {
      updateAnime(anime.id, { status: newStatus, watchedEpisodes: nextWatched });
      setSaveSuccessMsg('Durum güncellendi!');
    } else {
      addToList(anime, newStatus, nextWatched, myScore, {
        currentSeason: seasonNum,
      });
      setSaveSuccessMsg('Listene eklendi!');
    }

    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Score change
  const handleScoreChange = (score: number) => {
    setMyScore(score);
    if (inList) {
      updateAnime(anime.id, { myScore: score });
    }
  };

  // Explicit Save / Add to List button
  const handleSaveToList = () => {
    addToList(anime, status, watched, myScore, {
      currentSeason: seasonNum,
    });
    setSaveSuccessMsg('Listene kaydedildi!');
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Remove from list
  const handleDelete = () => {
    removeFromList(anime.id);
    onClose();
  };

  const progressPercent =
    anime.episodes > 0 ? Math.min(100, Math.round((watched / anime.episodes) * 100)) : 0;

  const currentItem = getAnimeFromList(anime.id) || anime;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalSheet, { backgroundColor: bgModal }]}>
          {/* Top Bar with Close & Favorite */}
          <View style={styles.topBar}>
            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              onPress={() => {
                if (inList) {
                  toggleFavorite(anime.id);
                } else {
                  addToList(anime, status, watched, myScore, {
                    isFavorite: true,
                    currentSeason: seasonNum,
                  });
                }
              }}
              hitSlop={8}>
              <HeartIcon
                size={20}
                color={currentItem.isFavorite ? '#EF4444' : subColor}
                filled={currentItem.isFavorite}
              />
            </Pressable>

            <View style={styles.dragPill} />

            <Pressable
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
              onPress={onClose}
              hitSlop={8}>
              <CloseIcon size={18} color={subColor} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Poster & Header Info */}
            <View style={styles.headerRow}>
              <Image
                source={anime.image}
                style={styles.poster}
                contentFit="cover"
                transition={300}
              />
              <View style={styles.headerInfo}>
                <Text style={[styles.title, { color: textColor }]}>
                  {anime.title}
                </Text>
                {anime.japaneseTitle && (
                  <Text style={[styles.jpTitle, { color: subColor }]}>
                    {anime.japaneseTitle}
                  </Text>
                )}
                <View style={styles.scoreRow}>
                  <StarIcon size={14} color="#FFBE1A" />
                  <Text style={[styles.scoreValue, { color: textColor }]}>
                    {anime.score.toFixed(2)}
                  </Text>
                  <Text style={[styles.scoreSub, { color: subColor }]}>
                    • MAL Puanı
                  </Text>
                </View>
                <Text style={[styles.metaDetail, { color: subColor }]}>
                  {anime.studio} • {anime.year} • {anime.format}
                </Text>

                {/* List Status Badge */}
                <View style={styles.listStatusBadgeContainer}>
                  {inList ? (
                    <View style={styles.inListBadge}>
                      <CheckIcon size={12} color="#10B981" />
                      <Text style={styles.inListBadgeText}>Listende Ekli</Text>
                    </View>
                  ) : (
                    <View style={styles.notInListBadge}>
                      <Text style={styles.notInListBadgeText}>Henüz Listede Değil</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Success Feedback Banner */}
            {saveSuccessMsg && (
              <View style={styles.successBanner}>
                <CheckIcon size={14} color="#10B981" />
                <Text style={styles.successBannerText}>{saveSuccessMsg}</Text>
              </View>
            )}

            {/* Status Selection / Add to List Buttons */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>
                  {inList ? 'İzleme Durumu' : 'Durum Seç ve Listene Kaydet'}
                </Text>
                <Text style={[styles.sectionSubtitle, { color: '#F59E0B' }]}>
                  {inList ? 'Listede' : 'Birine basınca eklenir'}
                </Text>
              </View>
              <View style={styles.statusChipsContainer}>
                {STATUS_OPTIONS.map((opt) => {
                  const isSelected = status === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[
                        styles.statusChip,
                        isSelected
                          ? styles.statusChipSelected
                          : [styles.statusChipNormal, { backgroundColor: bgModal, borderColor: borderCol }],
                      ]}
                      onPress={() => handleStatusChange(opt.id)}>
                      <Text
                        style={[
                          styles.statusChipText,
                          isSelected ? styles.statusChipTextSelected : { color: textColor },
                        ]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {!inList && (
                <Pressable
                  style={({ pressed }) => [
                    styles.primaryAddBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSaveToList}>
                  <PlusIcon size={16} color="#18181B" />
                  <Text style={styles.primaryAddBtnText}>Listeme Ekle</Text>
                </Pressable>
              )}
            </View>

            {/* Episode Tracker Section */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Bölüm Takibi</Text>
                <Text style={[styles.sectionSubtitle, { color: '#F59E0B' }]}>
                  %{progressPercent} Tamamlandı
                </Text>
              </View>

              {/* Progress Bar */}
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressBar,
                    {
                      width: `${progressPercent}%`,
                      backgroundColor: status === 'completed' ? '#10B981' : '#F59E0B',
                    },
                  ]}
                />
              </View>

              {/* Stepper Controls */}
              <View style={styles.stepperRow}>
                <Pressable
                  style={({ pressed }) => [
                    styles.stepperBtn,
                    { backgroundColor: bgModal, borderColor: borderCol },
                    pressed && styles.pressed,
                  ]}
                  onPress={handleDecrement}
                  disabled={watched <= 0}>
                  <Text style={[styles.stepperBtnText, { color: textColor }]}>-</Text>
                </Pressable>

                <View style={styles.stepperDisplay}>
                  <Text style={[styles.watchedCount, { color: textColor }]}>
                    {watched}
                  </Text>
                  <Text style={[styles.totalCount, { color: subColor }]}>
                    / {anime.episodes > 0 ? anime.episodes : '??'} Bölüm
                  </Text>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.stepperBtn,
                    { backgroundColor: '#FFBE1A' },
                    pressed && styles.pressed,
                  ]}
                  onPress={handleIncrement}
                  disabled={anime.episodes > 0 && watched >= anime.episodes}>
                  <PlusIcon size={16} color="#18181B" />
                </Pressable>
              </View>

              {/* Season Stepper Row */}
              <View style={[styles.seasonStepperRow, { borderTopColor: borderCol }]}>
                <Text style={[styles.seasonLabel, { color: subColor }]}>Takip Edilen Sezon</Text>
                <View style={styles.seasonControls}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.seasonBtn,
                      { backgroundColor: bgModal, borderColor: borderCol },
                      pressed && styles.pressed,
                    ]}
                    onPress={() => handleSeasonChange(-1)}
                    disabled={seasonNum <= 1}>
                    <Text style={[styles.seasonBtnText, { color: textColor }]}>-</Text>
                  </Pressable>
                  <Text style={[styles.seasonValue, { color: textColor }]}>
                    {seasonNum}. Sezon
                  </Text>
                  <Pressable
                    style={({ pressed }) => [
                      styles.seasonBtn,
                      { backgroundColor: bgModal, borderColor: borderCol },
                      pressed && styles.pressed,
                    ]}
                    onPress={() => handleSeasonChange(1)}>
                    <PlusIcon size={13} color={textColor} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* My Score Rating (1 - 10) */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <View style={styles.sectionTitleRow}>
                <Text style={[styles.sectionTitle, { color: textColor }]}>Senin Puanın</Text>
                <Text style={[styles.sectionSubtitle, { color: '#F59E0B' }]}>
                  {myScore > 0 ? `${myScore} / 10 ★` : 'Puanlanmadı'}
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.ratingRow}>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((star) => (
                  <Pressable
                    key={star}
                    style={[
                      styles.ratingStarBtn,
                      myScore >= star
                        ? styles.ratingStarBtnActive
                        : [styles.ratingStarBtnInactive, { backgroundColor: bgModal }],
                    ]}
                    onPress={() => handleScoreChange(star)}>
                    <Text
                      style={[
                        styles.ratingStarText,
                        myScore >= star ? styles.ratingStarTextActive : { color: subColor },
                      ]}>
                      {star}★
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            {/* Genres */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 8 }]}>Türler</Text>
              <View style={styles.genreTags}>
                {anime.genres.map((g) => (
                  <View
                    key={g}
                    style={[
                      styles.genreTag,
                      { backgroundColor: bgModal, borderColor: borderCol },
                    ]}>
                    <Text style={[styles.genreTagText, { color: subColor }]}>{g}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Synopsis */}
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: elementBg, borderColor: borderCol },
              ]}>
              <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 6 }]}>Özet</Text>
              <Text style={[styles.synopsisText, { color: subColor }]}>
                {anime.synopsis}
              </Text>
            </View>

            {/* Delete / Remove button if in list */}
            {inList && (
              <Pressable
                style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
                onPress={handleDelete}>
                <TrashIcon size={16} color="#EF4444" />
                <Text style={styles.deleteBtnText}>Listemden Kaldır</Text>
              </Pressable>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingTop: 12,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  dragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9CA3AF',
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    gap: 14,
  },
  poster: {
    width: 100,
    height: 145,
    borderRadius: 12,
  },
  headerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
    marginBottom: 4,
  },
  jpTitle: {
    fontSize: 12,
    marginBottom: 6,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  scoreValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  scoreSub: {
    fontSize: 12,
  },
  metaDetail: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  listStatusBadgeContainer: {
    flexDirection: 'row',
  },
  inListBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  inListBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#10B981',
  },
  notInListBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  notInListBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D97706',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  successBannerText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#10B981',
  },
  sectionCard: {
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.1)',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  stepperBtnText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  stepperDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  watchedCount: {
    fontSize: 22,
    fontWeight: '800',
  },
  totalCount: {
    fontSize: 14,
    fontWeight: '500',
  },
  seasonStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  seasonLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  seasonControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  seasonBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seasonBtnText: {
    fontSize: 16,
    fontWeight: '700',
  },
  seasonValue: {
    fontSize: 13.5,
    fontWeight: '700',
    minWidth: 68,
    textAlign: 'center',
  },
  statusChipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  statusChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusChipSelected: {
    backgroundColor: '#FFBE1A',
  },
  statusChipNormal: {
    borderWidth: 1,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusChipTextSelected: {
    color: '#18181B',
    fontWeight: '700',
  },
  primaryAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFBE1A',
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 6,
    gap: 6,
  },
  primaryAddBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#18181B',
  },
  ratingRow: {
    gap: 6,
    paddingVertical: 4,
  },
  ratingStarBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  ratingStarBtnActive: {
    backgroundColor: '#FFBE1A',
  },
  ratingStarBtnInactive: {
    borderWidth: 1,
    borderColor: 'transparent',
  },
  ratingStarText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ratingStarTextActive: {
    color: '#18181B',
  },
  genreTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  genreTag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  genreTagText: {
    fontSize: 11,
    fontWeight: '500',
  },
  synopsisText: {
    fontSize: 13,
    lineHeight: 18,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    gap: 6,
    marginTop: 6,
  },
  deleteBtnText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.75,
  },
});
