export type AnimeListStatus =
  | 'watching'
  | 'completed'
  | 'plan_to_watch'
  | 'on_hold'
  | 'dropped';

export type ProfileRow = {
  id: string;
  username: string | null;
  display_name?: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type UserAnimeRow = {
  id: number;
  user_id: string;
  anime_id: string;
  title: string;
  japanese_title: string | null;
  image: string | null;
  score: number;
  my_score: number;
  episodes: number;
  watched_episodes: number;
  current_episode: number;
  current_season: number;
  format: string;
  status: AnimeListStatus;
  genres: string[];
  year: number;
  season: string | null;
  airing: boolean;
  studio: string | null;
  synopsis: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
        };
        Update: {
          username?: string | null;
          display_name?: string | null;
          avatar_url?: string | null;
        };
        Relationships: [];
      };
      user_anime_list: {
        Row: UserAnimeRow;
        Insert: {
          user_id: string;
          anime_id: string;
          title?: string;
          japanese_title?: string | null;
          image?: string | null;
          score?: number;
          my_score?: number;
          episodes?: number;
          watched_episodes?: number;
          current_episode?: number;
          current_season?: number;
          format?: string;
          status?: AnimeListStatus;
          genres?: string[];
          year?: number;
          season?: string | null;
          airing?: boolean;
          studio?: string | null;
          synopsis?: string | null;
          is_favorite?: boolean;
        };
        Update: {
          title?: string;
          japanese_title?: string | null;
          image?: string | null;
          score?: number;
          my_score?: number;
          episodes?: number;
          watched_episodes?: number;
          current_episode?: number;
          current_season?: number;
          format?: string;
          status?: AnimeListStatus;
          genres?: string[];
          year?: number;
          season?: string | null;
          airing?: boolean;
          studio?: string | null;
          synopsis?: string | null;
          is_favorite?: boolean;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export interface SupabaseConnectionResult {
  ok: boolean;
  message: string;
}
