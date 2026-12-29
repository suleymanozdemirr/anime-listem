import {
  AnimeCatalogItem,
  AnimeFormat,
  AnimeItem,
  mergeCatalogWithUserTracking,
} from '@/types/anime';

const TENRAI_BASE_URL = 'https://api.tenrai.org/v1';
const REQUEST_TIMEOUT_MS = 9000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MIN_REQUEST_INTERVAL_MS = 300; // Rate-limit spacing

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const responseCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();
let lastRequestTimestamp = 0;
let rateLimitQueue: Promise<void> = Promise.resolve();

const waitForRateLimitSlot = async (): Promise<void> => {
  const prev = rateLimitQueue;
  let release!: () => void;
  rateLimitQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  const elapsed = Date.now() - lastRequestTimestamp;
  if (elapsed < MIN_REQUEST_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, MIN_REQUEST_INTERVAL_MS - elapsed));
  }
  lastRequestTimestamp = Date.now();
  release();
};

export interface TenraiImageSet {
  image_url?: string;
  small_image_url?: string;
  large_image_url?: string;
}

export interface TenraiAnimeItem {
  mal_id: number;
  url?: string;
  images?: {
    jpg?: TenraiImageSet;
    webp?: TenraiImageSet;
  };
  title: string;
  title_english?: string | null;
  title_japanese?: string | null;
  type?: string | null;
  source?: string | null;
  episodes?: number | null;
  status?: string | null;
  airing?: boolean;
  aired?: {
    from?: string | null;
    to?: string | null;
    string?: string | null;
  };
  score?: number | null;
  scored_by?: number | null;
  rank?: number | null;
  popularity?: number | null;
  synopsis?: string | null;
  year?: number | null;
  season?: string | null;
  studios?: { mal_id: number; name: string }[];
  genres?: { mal_id: number; name: string }[];
  broadcast?: {
    day?: string | null;
    time?: string | null;
    timezone?: string | null;
    string?: string | null;
  };
}

export interface TenraiGenreItem {
  mal_id: number;
  name: string;
  count?: number;
}

export interface TenraiGenresResponse {
  data: TenraiGenreItem[];
}

export type GenreCategoryFilter = 'genres' | 'themes' | 'demographics';
export interface TenraiAnimeResponse {
  data: TenraiAnimeItem[];
  pagination?: {
    last_visible_page: number;
    has_next_page: boolean;
    current_page: number;
  };
}

/**
 * Fetch from Tenrai API v1 with TTL cache, in-flight deduplication,
 * rate-limit spacing, 429 retry, and timeout.
 */
async function fetchFromApi<T>(path: string, forceRefresh = false): Promise<T> {
  if (!forceRefresh) {
    const cached = responseCache.get(path) as CacheEntry<T> | undefined;
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
  }

  const existingInFlight = inFlightRequests.get(path) as Promise<T> | undefined;
  if (existingInFlight) {
    return existingInFlight;
  }

  const fetchWithTimeout = async (url: string): Promise<Response> => {
    await waitForRateLimitSlot();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const requestPromise = (async (): Promise<T> => {
    const urlTenrai = `${TENRAI_BASE_URL}${path}`;

    let res: Response;
    try {
      res = await fetchWithTimeout(urlTenrai);
      if (res.status === 429) {
        const retryAfterSec = Number(res.headers.get('Retry-After')) || 1;
        await new Promise((r) =>
          setTimeout(r, Math.min(3000, retryAfterSec * 1000))
        );
        res = await fetchWithTimeout(urlTenrai);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error('Tenrai API isteği zaman aşımına uğradı.');
      }
      throw new Error('Tenrai API bağlantısı kurulamadı.');
    }

    if (!res.ok) {
      throw new Error(
        `Tenrai API hatası (${res.status}): ${res.statusText || 'Sunucu yanıt vermedi'}`
      );
    }

    const json = (await res.json()) as T;
    responseCache.set(path, {
      data: json,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });
    return json;
  })().finally(() => {
    inFlightRequests.delete(path);
  });

  inFlightRequests.set(path, requestPromise);
  return requestPromise;
}

/**
 * Normalizes raw Tenrai item into pure catalog metadata (no fake user tracking).
 */
export function mapTenraiToCatalogItem(item: TenraiAnimeItem): AnimeCatalogItem {
  const imageUrl =
    item.images?.webp?.large_image_url ||
    item.images?.webp?.image_url ||
    item.images?.jpg?.large_image_url ||
    item.images?.jpg?.image_url ||
    '';

  let format: AnimeFormat = 'TV';
  if (item.type === 'Movie') format = 'Movie';
  else if (item.type === 'OVA') format = 'OVA';
  else if (item.type === 'ONA') format = 'ONA';
  else if (item.type === 'Special') format = 'Special';

  const totalEpisodes =
    typeof item.episodes === 'number' && item.episodes > 0 ? item.episodes : 0;

  let calculatedYear = typeof item.year === 'number' ? item.year : 0;
  if (!calculatedYear && item.aired?.from) {
    const parsed = new Date(item.aired.from).getFullYear();
    if (!Number.isNaN(parsed)) {
      calculatedYear = parsed;
    }
  }
  if (!calculatedYear || Number.isNaN(calculatedYear)) {
    calculatedYear = 0;
  }

  const studioName =
    Array.isArray(item.studios) && item.studios.length > 0 && item.studios[0]?.name
      ? item.studios[0].name
      : 'Bilinmiyor';

  const genres = Array.isArray(item.genres)
    ? item.genres.map((g) => g?.name).filter((name): name is string => Boolean(name))
    : [];

  const rawTitle = (item.title || '').trim() || 'İsimsiz Anime';
  const rawEnglish = (item.title_english || '').trim();
  const englishTitle =
    rawEnglish && rawEnglish !== rawTitle ? rawEnglish : undefined;

  return {
    id: String(item.mal_id),
    title: rawTitle,
    englishTitle,
    japaneseTitle: item.title_japanese || '',
    image: imageUrl,
    score: typeof item.score === 'number' ? Number(item.score.toFixed(2)) : 0,
    episodes: totalEpisodes,
    format,
    genres,
    year: calculatedYear,
    season: item.season || undefined,
    airing: Boolean(item.airing),
    studio: studioName,
    synopsis:
      item.synopsis || 'Bu anime hakkında henüz bir özet eklenmedi.',
  };
}

/**
 * Maps raw Tenrai item into AnimeItem without inventing user scores, watched counts, or favorites.
 */
export function mapTenraiToAnimeItem(
  item: TenraiAnimeItem,
  defaultStatus: AnimeItem['status'] = 'plan_to_watch'
): AnimeItem {
  return mergeCatalogWithUserTracking(mapTenraiToCatalogItem(item), {
    status: defaultStatus,
    watchedEpisodes: 0,
    currentSeason: 1,
    myScore: 0,
    isFavorite: false,
  });
}

export function normalizeSearchQuery(query: string): string {
  return query.replace(/ı/g, 'i').replace(/İ/g, 'I').trim();
}

export type ScheduleDayFilter =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface ScheduleAnimeEntry {
  anime: AnimeItem;
  broadcastDay: string | null;
  broadcastTime: string | null;
  broadcastString: string | null;
  localDay: ScheduleDayFilter | null;
  localTime: string | null;
}

const JS_WEEKDAYS: ScheduleDayFilter[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

function parseJstDayIndex(dayStr?: string | null): number | null {
  if (!dayStr) return null;
  const norm = dayStr.trim().toLowerCase().replace(/s$/, '');
  const idx = JS_WEEKDAYS.indexOf(norm as ScheduleDayFilter);
  return idx >= 0 ? idx : null;
}

export function convertJstBroadcastToLocal(
  dayStr?: string | null,
  timeStr?: string | null
): { localDay: ScheduleDayFilter | null; localTime: string | null } {
  const jstDayIdx = parseJstDayIndex(dayStr);
  if (jstDayIdx === null) {
    return { localDay: null, localTime: null };
  }

  if (!timeStr) {
    return { localDay: JS_WEEKDAYS[jstDayIdx], localTime: null };
  }

  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) {
    return { localDay: JS_WEEKDAYS[jstDayIdx], localTime: null };
  }

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return { localDay: JS_WEEKDAYS[jstDayIdx], localTime: null };
  }

  // Reference week: 2024-01-07 is Sunday (0). JST is fixed UTC+9 (no DST).
  const utcMs = Date.UTC(2024, 0, 7 + jstDayIdx, hours - 9, minutes);
  const localDate = new Date(utcMs);

  const localDay = JS_WEEKDAYS[localDate.getDay()] ?? null;
  const localTime = `${String(localDate.getHours()).padStart(2, '0')}:${String(
    localDate.getMinutes()
  ).padStart(2, '0')}`;

  return { localDay, localTime };
}

export const tenraiApi = {
  clearCache(): void {
    responseCache.clear();
  },

  /**
   * Fetches top rated / popular anime from Tenrai API v1
   */
  async getTopAnime(
    page = 1,
    filter?: 'airing' | 'bypopularity' | 'favorite',
    forceRefresh = false
  ): Promise<AnimeItem[]> {
    const query = filter ? `?page=${page}&filter=${filter}` : `?page=${page}`;
    const response = await fetchFromApi<TenraiAnimeResponse>(
      `/top/anime${query}`,
      forceRefresh
    );
    return (response.data || [])
      .filter((item) => item && item.mal_id != null)
      .map((item) => mapTenraiToAnimeItem(item, 'plan_to_watch'));
  },

  /**
   * Searches anime by query keyword on Tenrai API v1
   */
  async searchAnime(query: string, page = 1): Promise<AnimeItem[]> {
    const normalized = normalizeSearchQuery(query);
    if (!normalized) return [];
    const encoded = encodeURIComponent(normalized);
    const response = await fetchFromApi<TenraiAnimeResponse>(
      `/anime?q=${encoded}&page=${page}&limit=24&sfw=true&order_by=score&sort=desc`
    );
    return (response.data || [])
      .filter((item) => item && item.mal_id != null)
      .map((item) => mapTenraiToAnimeItem(item, 'plan_to_watch'));
  },

  /**
   * Searches anime by optional query (>= 3 chars) and/or MAL genre IDs with pagination.
   */
  async searchAnimeWithFilters(params: {
    query?: string;
    genreIds?: number[];
    page?: number;
  }): Promise<{ items: AnimeItem[]; hasNextPage: boolean }> {
    const trimmed = normalizeSearchQuery(params.query ?? '');
    const genreIds = params.genreIds ?? [];
    const page = params.page ?? 1;

    if (trimmed.length < 3 && genreIds.length === 0) {
      return { items: [], hasNextPage: false };
    }

    const qsParts: string[] = [
      `page=${page}`,
      'limit=24',
      'sfw=true',
      'order_by=score',
      'sort=desc',
    ];
    if (trimmed.length >= 3) {
      qsParts.push(`q=${encodeURIComponent(trimmed)}`);
    }
    if (genreIds.length > 0) {
      qsParts.push(`genres=${genreIds.join(',')}`);
    }

    const response = await fetchFromApi<TenraiAnimeResponse>(
      `/anime?${qsParts.join('&')}`
    );

    const items = (response.data || [])
      .filter((item) => item && item.mal_id != null)
      .map((item) => mapTenraiToAnimeItem(item, 'plan_to_watch'));

    return {
      items,
      hasNextPage: Boolean(response.pagination?.has_next_page),
    };
  },

  /**
   * Fetches genre/theme/demographic taxonomy from Tenrai API (cached via fetchFromApi TTL).
   * Excludes Hentai (12) and Erotica (49).
   */
  async getAnimeGenres(
    filter: GenreCategoryFilter
  ): Promise<TenraiGenreItem[]> {
    const response = await fetchFromApi<TenraiGenresResponse>(
      `/genres/anime?filter=${filter}`
    );
    return (response.data || []).filter((item) => {
      if (!item || item.mal_id == null) return false;
      const lower = (item.name || '').toLowerCase();
      return lower !== 'hentai' && lower !== 'erotica' && item.mal_id !== 12 && item.mal_id !== 49;
    });
  },

  /**
   * Picks a random SFW anime matching filters (or from all SFW anime when no filter/query).
   */
  async getRandomFilteredAnime(params: {
    query?: string;
    genreIds?: number[];
  }): Promise<AnimeItem | null> {
    const trimmed = normalizeSearchQuery(params.query ?? '');
    const genreIds = params.genreIds ?? [];

    if (trimmed.length < 3 && genreIds.length === 0) {
      const response = await fetchFromApi<{ data: TenraiAnimeItem }>(
        '/random/anime?sfw=true',
        true
      );
      return response.data ? mapTenraiToAnimeItem(response.data, 'plan_to_watch') : null;
    }

    const { items } = await this.searchAnimeWithFilters({
      query: trimmed,
      genreIds,
      page: 1,
    });
    if (items.length === 0) return null;
    return items[Math.floor(Math.random() * items.length)];
  },

  /**
   * Fetches currently airing anime for the current season
   */
  async getCurrentSeason(page = 1): Promise<AnimeItem[]> {
    const response = await fetchFromApi<TenraiAnimeResponse>(`/seasons/now?page=${page}`);
    return (response.data || [])
      .filter((item) => item && item.mal_id != null)
      .map((item) => mapTenraiToAnimeItem(item, 'plan_to_watch'));
  },

  /**
   * Fetches weekly broadcast schedules, optionally filtered by JST day.
   */
  async getSchedules(day?: ScheduleDayFilter): Promise<ScheduleAnimeEntry[]> {
    const path = day
      ? `/schedules?filter=${day}&limit=25`
      : '/schedules?limit=25';
    const response = await fetchFromApi<TenraiAnimeResponse>(path);
    return (response.data || [])
      .filter((item) => item && item.mal_id != null)
      .map((item) => {
        const broadcastDay = item.broadcast?.day ?? null;
        const broadcastTime = item.broadcast?.time ?? null;
        const { localDay, localTime } = convertJstBroadcastToLocal(
          broadcastDay,
          broadcastTime
        );
        return {
          anime: mapTenraiToAnimeItem(item, 'plan_to_watch'),
          broadcastDay,
          broadcastTime,
          broadcastString: item.broadcast?.string ?? null,
          localDay,
          localTime,
        };
      });
  },

  /**
   * Fetches schedules for a device-local weekday by converting JST (UTC+9)
   * broadcast times and shifting across adjacent JST days when needed.
   */
  async getLocalScheduleForDay(
    targetLocalDay: ScheduleDayFilter
  ): Promise<ScheduleAnimeEntry[]> {
    const idx = JS_WEEKDAYS.indexOf(targetLocalDay);
    const prevDay = JS_WEEKDAYS[(idx + 6) % 7];
    const nextDay = JS_WEEKDAYS[(idx + 1) % 7];

    // Device local offset in minutes relative to UTC (e.g. +180 for TRT) vs JST (+540)
    const diffFromJstMinutes = -new Date().getTimezoneOffset() - 9 * 60;
    const jstDaysToFetch: ScheduleDayFilter[] =
      diffFromJstMinutes < 0
        ? [targetLocalDay, nextDay]
        : diffFromJstMinutes > 0
          ? [prevDay, targetLocalDay]
          : [targetLocalDay];

    const batches = await Promise.all(
      jstDaysToFetch.map((d) => this.getSchedules(d))
    );

    const seen = new Set<string>();
    const results: ScheduleAnimeEntry[] = [];
    for (const batch of batches) {
      for (const entry of batch) {
        if (entry.localDay !== targetLocalDay) continue;
        if (seen.has(entry.anime.id)) continue;
        seen.add(entry.anime.id);
        results.push(entry);
      }
    }
    return results;
  },

  /**
   * Fetches a single anime details by mal_id
   */
  async getAnimeById(id: number | string): Promise<AnimeItem> {
    const response = await fetchFromApi<{ data: TenraiAnimeItem }>(`/anime/${id}/full`);
    return mapTenraiToAnimeItem(response.data);
  },
};
