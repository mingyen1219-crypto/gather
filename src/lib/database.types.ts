export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      circle_members: {
        Row: {
          circle_id: number
          id: number
          is_pinned?: boolean | null
          joined_at: string
          role: string
          show_on_profile?: boolean | null
          sort_order?: number | null
          user_id: string
        }
        Insert: {
          circle_id: number
          id?: never
          is_pinned?: boolean | null
          joined_at?: string
          role?: string
          show_on_profile?: boolean | null
          sort_order?: number | null
          user_id: string
        }
        Update: {
          circle_id?: number
          id?: never
          is_pinned?: boolean | null
          joined_at?: string
          role?: string
          show_on_profile?: boolean | null
          sort_order?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "circle_members_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "circle_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      circles: {
        Row: {
          cover_image_url: string | null
          cover_theme: string
          created_at: string
          created_by: string | null
          description: string
          emoji: string
          id: number
          invite_code: string
          name: string
          prompt_day: number
        }
        Insert: {
          cover_image_url?: string | null
          cover_theme?: string
          created_at?: string
          created_by?: string | null
          description?: string
          emoji?: string
          id?: never
          invite_code: string
          name: string
          prompt_day?: number
        }
        Update: {
          cover_image_url?: string | null
          cover_theme?: string
          created_at?: string
          created_by?: string | null
          description?: string
          emoji?: string
          id?: never
          invite_code?: string
          name?: string
          prompt_day?: number
        }
        Relationships: [
          {
            foreignKeyName: "circles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          circle_id: number
          content: string
          created_at: string
          daily_moment_id: number | null
          id: number
          music_share_id: number | null
          poll_id: number | null
          prompt_response_id: number | null
          updated_at?: string | null
          user_id: string
        }
        Insert: {
          circle_id: number
          content: string
          created_at?: string
          daily_moment_id?: number | null
          id?: never
          music_share_id?: number | null
          poll_id?: number | null
          prompt_response_id?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          circle_id?: number
          content?: string
          created_at?: string
          daily_moment_id?: number | null
          id?: never
          music_share_id?: number | null
          poll_id?: number | null
          prompt_response_id?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_daily_moment_id_fkey"
            columns: ["daily_moment_id"]
            isOneToOne: false
            referencedRelation: "daily_moments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_prompt_response_id_fkey"
            columns: ["prompt_response_id"]
            isOneToOne: false
            referencedRelation: "prompt_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_moments: {
        Row: {
          caption: string
          circle_id: number
          created_at: string
          id: number
          location_label: string | null
          moment_tag: string
          photo_paths: string[]
          updated_at?: string | null
          user_id: string
        }
        Insert: {
          caption?: string
          circle_id: number
          created_at?: string
          id?: never
          location_label?: string | null
          moment_tag?: string
          photo_paths?: string[]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          caption?: string
          circle_id?: number
          created_at?: string
          id?: never
          location_label?: string | null
          moment_tag?: string
          photo_paths?: string[]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_moments_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_moments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      music_shares: {
        Row: {
          artist: string
          circle_id: number
          created_at: string
          id: number
          note: string
          song_url: string | null
          title: string
          updated_at?: string | null
          user_id: string
          vibe_tag: string
        }
        Insert: {
          artist: string
          circle_id: number
          created_at?: string
          id?: never
          note?: string
          song_url?: string | null
          title: string
          updated_at?: string | null
          user_id: string
          vibe_tag?: string
        }
        Update: {
          artist?: string
          circle_id?: number
          created_at?: string
          id?: never
          note?: string
          song_url?: string | null
          title?: string
          updated_at?: string | null
          user_id?: string
          vibe_tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_shares_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "music_shares_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_options: {
        Row: {
          circle_id: number
          created_at: string
          id: number
          label: string
          poll_id: number
          sort_order: number
        }
        Insert: {
          circle_id: number
          created_at?: string
          id?: never
          label: string
          poll_id: number
          sort_order?: number
        }
        Update: {
          circle_id?: number
          created_at?: string
          id?: never
          label?: string
          poll_id?: number
          sort_order?: number
        }
        Relationships: []
      }
      poll_votes: {
        Row: {
          circle_id: number
          created_at: string
          id: number
          option_id: number
          poll_id: number
          user_id: string
        }
        Insert: {
          circle_id: number
          created_at?: string
          id?: never
          option_id: number
          poll_id: number
          user_id: string
        }
        Update: {
          circle_id?: number
          created_at?: string
          id?: never
          option_id?: number
          poll_id?: number
          user_id?: string
        }
        Relationships: []
      }
      polls: {
        Row: {
          circle_id: number
          created_at: string
          created_by: string | null
          description: string
          id: number
          question: string
        }
        Insert: {
          circle_id: number
          created_at?: string
          created_by?: string | null
          description?: string
          id?: never
          question: string
        }
        Update: {
          circle_id?: number
          created_at?: string
          created_by?: string | null
          description?: string
          id?: never
          question?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_color: string
          avatar_path: string | null
          avatar_url?: string | null
          bio: string
          created_at: string
          current_status: string
          display_name: string
          hashtags?: string[] | null
          id: string
          preferred_language?: string | null
          updated_at: string
        }
        Insert: {
          avatar_color?: string
          avatar_path?: string | null
          avatar_url?: string | null
          bio?: string
          created_at?: string
          current_status?: string
          display_name: string
          hashtags?: string[] | null
          id: string
          preferred_language?: string | null
          updated_at?: string
        }
        Update: {
          avatar_color?: string
          avatar_path?: string | null
          avatar_url?: string | null
          bio?: string
          created_at?: string
          current_status?: string
          display_name?: string
          hashtags?: string[] | null
          id?: string
          preferred_language?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      prompt_library: {
        Row: {
          category: string
          id: number
          question: string
          subtitle: string
        }
        Insert: {
          category: string
          id?: never
          question: string
          subtitle?: string
        }
        Update: {
          category?: string
          id?: never
          question?: string
          subtitle?: string
        }
        Relationships: []
      }
      prompt_responses: {
        Row: {
          circle_id: number
          content: string
          created_at: string
          id: number
          mood: string | null
          photo_paths: string[]
          prompt_id: number
          updated_at: string
          user_id: string
        }
        Insert: {
          circle_id: number
          content?: string
          created_at?: string
          id?: never
          mood?: string | null
          photo_paths?: string[]
          prompt_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          circle_id?: number
          content?: string
          created_at?: string
          id?: never
          mood?: string | null
          photo_paths?: string[]
          prompt_id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_responses_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_responses_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "weekly_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_responses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reactions: {
        Row: {
          circle_id: number
          created_at: string
          daily_moment_id: number | null
          emoji: string
          id: number
          music_share_id: number | null
          poll_id: number | null
          prompt_response_id: number | null
          user_id: string
        }
        Insert: {
          circle_id: number
          created_at?: string
          daily_moment_id?: number | null
          emoji: string
          id?: never
          music_share_id?: number | null
          poll_id?: number | null
          prompt_response_id?: number | null
          user_id: string
        }
        Update: {
          circle_id?: number
          created_at?: string
          daily_moment_id?: number | null
          emoji?: string
          id?: never
          music_share_id?: number | null
          poll_id?: number | null
          prompt_response_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactions_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactions_daily_moment_id_fkey"
            columns: ["daily_moment_id"]
            isOneToOne: false
            referencedRelation: "daily_moments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactions_prompt_response_id_fkey"
            columns: ["prompt_response_id"]
            isOneToOne: false
            referencedRelation: "prompt_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          allow_public_signup: boolean
          announcement_active: boolean
          announcement_banner: string
          default_prompt_day: number
          id: number
          site_name: string
          tagline: string
          updated_at: string
        }
        Insert: {
          allow_public_signup?: boolean
          announcement_active?: boolean
          announcement_banner?: string
          default_prompt_day?: number
          id?: number
          site_name?: string
          tagline?: string
          updated_at?: string
        }
        Update: {
          allow_public_signup?: boolean
          announcement_active?: boolean
          announcement_banner?: string
          default_prompt_day?: number
          id?: number
          site_name?: string
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      weekly_prompts: {
        Row: {
          category: string
          circle_id: number
          created_at: string
          created_by: string | null
          ends_at: string
          id: number
          is_active: boolean
          prompt_note: string
          question: string
          starts_at: string
          week_label: string
        }
        Insert: {
          category?: string
          circle_id: number
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: never
          is_active?: boolean
          prompt_note?: string
          question: string
          starts_at?: string
          week_label?: string
        }
        Update: {
          category?: string
          circle_id?: number
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: never
          is_active?: boolean
          prompt_note?: string
          question?: string
          starts_at?: string
          week_label?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_prompts_circle_id_fkey"
            columns: ["circle_id"]
            isOneToOne: false
            referencedRelation: "circles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_prompts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_get_dashboard_stats: { Args: Record<string, never>; Returns: Json }
      admin_get_member_activity: {
        Args: { p_circle_id?: number | null }
        Returns: {
          avatar_color: string
          circle_emoji: string
          circle_id: number
          circle_name: string
          days_inactive: number
          display_name: string
          email: string
          is_site_owner: boolean
          joined_at: string
          last_active_at: string
          membership_id: number
          role: string
          total_actions: number
          user_id: string
        }[]
      }
      admin_list_users: {
        Args: Record<string, never>
        Returns: {
          admin_role: string | null
          avatar_color: string
          circle_count: number
          created_at: string
          current_status: string
          display_name: string
          email: string
          id: string
          is_admin: boolean
          last_sign_in_at: string | null
          moment_count: number
          response_count: number
        }[]
      }
      admin_remove_member_from_circle: {
        Args: { p_membership_id: number }
        Returns: undefined
      }
      admin_set_user_admin: {
        Args: { p_is_admin: boolean; p_user_id: string }
        Returns: undefined
      }
      get_invite_host_name: {
        Args: { p_invite_code: string }
        Returns: string | null
      }
      get_public_invite_teaser: {
        Args: { p_code: string }
        Returns: {
          circle_id: number
          cover_image_url: string | null
          cover_theme: string
          current_question: string | null
          description: string
          emoji: string
          member_count: number
          name: string
          response_count: number
          week_label: string | null
        }[]
      }
      is_admin: { Args: Record<string, never>; Returns: boolean }
      join_circle_by_code: { Args: { p_code: string }; Returns: number }
      save_circle_sort_order: {
        Args: { p_circle_ids: number[] }
        Returns: undefined
      }
      set_circle_pinned: {
        Args: { p_circle_id: number; p_is_pinned: boolean }
        Returns: undefined
      }
      set_circle_show_on_profile: {
        Args: { p_circle_id: number; p_show: boolean }
        Returns: undefined
      }
      set_circle_cover_image: {
        Args: { p_circle_id: number; p_cover_image_url?: string | null }
        Returns: undefined
      }
      preview_circle_invite: {
        Args: { p_code: string }
        Returns: {
          already_member: boolean
          circle_id: number
          cover_theme: string
          description: string
          emoji: string
          member_count: number
          name: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"]
export type Circle = Database["public"]["Tables"]["circles"]["Row"]
export type CircleMember = Database["public"]["Tables"]["circle_members"]["Row"]
export type WeeklyPrompt = Database["public"]["Tables"]["weekly_prompts"]["Row"]
export type PromptResponse = Database["public"]["Tables"]["prompt_responses"]["Row"]
export type DailyMoment = Database["public"]["Tables"]["daily_moments"]["Row"]
export type MusicShare = Database["public"]["Tables"]["music_shares"]["Row"]
export type Poll = Database["public"]["Tables"]["polls"]["Row"]
export type PollOption = Database["public"]["Tables"]["poll_options"]["Row"]
export type PollVote = Database["public"]["Tables"]["poll_votes"]["Row"]
export type CommentRow = Database["public"]["Tables"]["comments"]["Row"]
export type ReactionRow = Database["public"]["Tables"]["reactions"]["Row"]
export type PromptLibraryItem = Database["public"]["Tables"]["prompt_library"]["Row"]
export type SiteSettings = Database["public"]["Tables"]["site_settings"]["Row"]
export type AdminUserRow = Database["public"]["Functions"]["admin_list_users"]["Returns"][number]
export type MemberActivityRow = Database["public"]["Functions"]["admin_get_member_activity"]["Returns"][number]
export type InviteTeaser = Database["public"]["Functions"]["get_public_invite_teaser"]["Returns"][number]
