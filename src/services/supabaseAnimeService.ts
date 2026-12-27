import {
  supabase,
  resolveActiveSessionUserId,
} from '@/services/supabase';
import type {
  AnimeCatalogItem,
  AnimeFormat,
  AnimeItem,
  UserAnimeTracking,
} from '@/types/anime';
import type { AnimeListStatus, Database, UserAnimeRow } from '@/types/supabase';

const VALID_FORMATS: AnimeFormat[] = ['TV', 'Movie', 'OVA', 'ONA', 'Special'];

const normalizeFormat = (value: string): AnimeFormat =>
  VALID_FORMATS.includes(value as AnimeFormat) ? (value as AnimeFormat) : 'TV';

/** Maps a Supabase user_anime_list row into the app's AnimeItem model. */
export function mapRowToAnimeItem(row: UserAnimeRow): AnimeItem {
  const watched = Math.max(
    0,
    row.watched_episodes > 0 ? row.watched_episodes : row.current_episode ?? 0
  );

  return {
    id: row.anime_id,
    title: row.title || 'İsimsiz Anime',
    japaneseTitle: row.japanese_title ?? undefined,
    image: row.image ?? '',
    score: Number(row.score ?? 0),
    myScore: row.my_score ?? 0,
    episodes: Math.max(0, row.episodes ?? 0),
    watchedEpisodes: watched,
    currentSeason: Math.max(1, row.current_season ?? 1),
    format: normalizeFormat(row.format),
    status: row.status,
    genres: Array.isArray(row.genres) ? row.genres : [],
    year: Math.max(0, row.year ?? 0),
    season: row.season ?? undefined,
    airing: Boolean(row.airing),
    studio: row.studio ?? 'Bilinmiyor',
    synopsis: row.synopsis ?? '',
    isFavorite: Boolean(row.is_favorite),
    updatedAt: row.updated_at,
  };
}

export const supabaseAnimeService = {
  /** Fetches the authenticated user's anime list from Supabase. */
  async fetchUserAnimeList(): Promise<AnimeItem[]> {
    const userId = await resolveActiveSessionUserId();
    const { data, error } = await supabase!
      .from('user_anime_list')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(`Anime listesi alınamadı: ${error.message}`);
    }

    return (data ?? []).map(mapRowToAnimeItem);
  },

  /**
   * Adds an anime to the user's Supabase list (or updates existing row via user_id + anime_id).
   */
  async upsertUserAnime(anime: AnimeItem): Promise<AnimeItem> {
    const userId = await resolveActiveSessionUserId();
    const watched = Math.max(0, anime.watchedEpisodes);
    const seasonNum = Math.max(1, anime.currentSeason ?? 1);

    const payload: Database['public']['Tables']['user_anime_list']['Insert'] = {
      user_id: userId,
      anime_id: anime.id,
      title: anime.title,
      japanese_title: anime.japaneseTitle ?? null,
      image: anime.image || null,
      score: Math.min(10, Math.max(0, anime.score)),
      my_score: Math.min(10, Math.max(0, anime.myScore ?? 0)),
      episodes: Math.max(0, anime.episodes),
      watched_episodes: watched,
      current_episode: watched,
      current_season: seasonNum,
      format: anime.format,
      status: anime.status,
      genres: anime.genres,
      year: Math.max(0, anime.year),
      season: anime.season ?? null,
      airing: Boolean(anime.airing),
      studio: anime.studio || null,
      synopsis: anime.synopsis || null,
      is_favorite: Boolean(anime.isFavorite),
    };

    const { data, error } = await supabase!
      .from('user_anime_list')
      .upsert(payload, { onConflict: 'user_id,anime_id' })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`Anime kaydedilemedi: ${error?.message ?? 'Bilinmeyen hata'}`);
    }

    return mapRowToAnimeItem(data);
  },

  /**
   * Updates ONLY user tracking fields without touching catalog metadata.
   */
  async updateUserTracking(
    animeId: string,
    updates: Partial<UserAnimeTracking>
  ): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const payload: Database['public']['Tables']['user_anime_list']['Update'] = {};
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.watchedEpisodes !== undefined) {
      const safeWatched = Math.max(0, updates.watchedEpisodes);
      payload.watched_episodes = safeWatched;
      payload.current_episode = safeWatched;
    }
    if (updates.currentSeason !== undefined) {
      payload.current_season = Math.max(1, updates.currentSeason);
    }
    if (updates.myScore !== undefined) {
      payload.my_score = Math.min(10, Math.max(0, updates.myScore));
    }
    if (updates.isFavorite !== undefined) {
      payload.is_favorite = Boolean(updates.isFavorite);
    }

    if (Object.keys(payload).length === 0) return;

    const { error } = await supabase!
      .from('user_anime_list')
      .update(payload)
      .eq('user_id', userId)
      .eq('anime_id', animeId);

    if (error) {
      throw new Error(`Takip bilgisi güncellenemedi: ${error.message}`);
    }
  },

  updateStatus(animeId: string, status: AnimeListStatus): Promise<void> {
    return this.updateUserTracking(animeId, { status });
  },

  updateWatchedEpisode(animeId: string, watchedEpisodes: number): Promise<void> {
    return this.updateUserTracking(animeId, { watchedEpisodes });
  },

  updateCurrentSeason(animeId: string, currentSeason: number): Promise<void> {
    return this.updateUserTracking(animeId, { currentSeason });
  },

  updatePersonalScore(animeId: string, myScore: number): Promise<void> {
    return this.updateUserTracking(animeId, { myScore });
  },

  toggleFavorite(animeId: string, isFavorite: boolean): Promise<void> {
    return this.updateUserTracking(animeId, { isFavorite });
  },

  /**
   * Updates ONLY catalog metadata columns for an anime already in the user's list,
   * preserving watched_episodes, current_episode, current_season, my_score, status, and is_favorite.
   */
  async refreshCatalogMetadataIfPresent(catalog: AnimeCatalogItem): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const { error } = await supabase!
      .from('user_anime_list')
      .update({
        title: catalog.title,
        japanese_title: catalog.japaneseTitle ?? null,
        image: catalog.image || null,
        score: Math.min(10, Math.max(0, catalog.score)),
        episodes: Math.max(0, catalog.episodes),
        format: catalog.format,
        genres: catalog.genres,
        year: Math.max(0, catalog.year),
        season: catalog.season ?? null,
        airing: Boolean(catalog.airing),
        studio: catalog.studio || null,
        synopsis: catalog.synopsis || null,
      })
      .eq('user_id', userId)
      .eq('anime_id', catalog.id);

    if (error) {
      throw new Error(`Katalog bilgisi güncellenemedi: ${error.message}`);
    }
  },

  /** Removes an anime from the authenticated user's Supabase list. */
  async removeUserAnime(animeId: string): Promise<void> {
    const userId = await resolveActiveSessionUserId();

    const { error } = await supabase!
      .from('user_anime_list')
      .delete()
      .eq('user_id', userId)
      .eq('anime_id', animeId);

    if (error) {
      throw new Error(`Anime listeden silinemedi: ${error.message}`);
    }
  },
};
