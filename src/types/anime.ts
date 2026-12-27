export type AnimeStatus =
  | 'all'
  | 'watching'
  | 'completed'
  | 'on_hold'
  | 'dropped'
  | 'plan_to_watch'
  | 'favorites';

export type AnimeFormat = 'TV' | 'Movie' | 'OVA' | 'ONA' | 'Special';

export type SortOption =
  | 'score_desc'
  | 'score_asc'
  | 'title_asc'
  | 'title_desc'
  | 'episodes_desc'
  | 'progress_desc';

/** Catalog metadata fetched from Jikan API (never holds user tracking state). */
export interface AnimeCatalogItem {
  id: string;
  title: string;
  japaneseTitle?: string;
  image: string;
  score: number;
  episodes: number;
  format: AnimeFormat;
  genres: string[];
  year: number;
  season?: string;
  airing?: boolean;
  studio: string;
  synopsis: string;
}

/** User-specific tracking fields stored in user list / database. */
export interface UserAnimeTracking {
  status: 'watching' | 'completed' | 'plan_to_watch' | 'on_hold' | 'dropped';
  watchedEpisodes: number;
  currentSeason?: number;
  myScore?: number;
  isFavorite: boolean;
  updatedAt: string;
}

/** Combined UI model preserving user tracking when catalog metadata updates. */
export interface AnimeItem extends AnimeCatalogItem, UserAnimeTracking { }

/**
 * Merges fresh Jikan catalog metadata with existing user tracking fields
 * so API refreshes never overwrite watchedEpisodes, currentSeason, myScore, status, or isFavorite.
 */
export function mergeCatalogWithUserTracking(
  catalog: AnimeCatalogItem,
  tracking?: Partial<UserAnimeTracking>
): AnimeItem {
  return {
    ...catalog,
    status: tracking?.status ?? 'plan_to_watch',
    watchedEpisodes: tracking?.watchedEpisodes ?? 0,
    currentSeason: tracking?.currentSeason ?? 1,
    myScore: tracking?.myScore ?? 0,
    isFavorite: tracking?.isFavorite ?? false,
    updatedAt: tracking?.updatedAt ?? new Date().toISOString(),
  };
}

export interface ListStats {
  total: number;
  watching: number;
  completed: number;
  planToWatch: number;
  onHold: number;
  dropped: number;
  episodesWatched: number;
  meanScore: number;
}

export type BottomBarTheme = 'obsidian' | 'amberGlow' | 'minimal' | 'deepBlue';
export type ActiveIndicatorStyle = 'pill' | 'dot' | 'glow';
export type DockWidth = 'compact' | 'normal' | 'expanded';

export interface BottomBarConfig {
  theme: BottomBarTheme;
  indicatorStyle: ActiveIndicatorStyle;
  showBadge: boolean;
  dockWidth: DockWidth;
}
