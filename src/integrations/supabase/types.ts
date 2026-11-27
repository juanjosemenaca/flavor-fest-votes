export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      editions: {
        Row: {
          id: string
          year: number
          contest_name: string
          voting_open: boolean
          results_published: boolean
          is_active: boolean
          event_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          year: number
          contest_name?: string
          voting_open?: boolean
          results_published?: boolean
          is_active?: boolean
          event_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          year?: number
          contest_name?: string
          voting_open?: boolean
          results_published?: boolean
          is_active?: boolean
          event_date?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      access_codes: {
        Row: {
          code: string
          created_at: string
          edition_id: string
          id: string
          label: string | null
          used: boolean
        }
        Insert: {
          code: string
          created_at?: string
          edition_id: string
          id?: string
          label?: string | null
          used?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          edition_id?: string
          id?: string
          label?: string | null
          used?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "access_codes_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "editions"
            referencedColumns: ["id"]
          },
        ]
      }
      attendees: {
        Row: {
          created_at: string
          edition_id: string
          email: string | null
          full_name: string
          first_name: string | null
          last_name: string | null
          dietary_notes: string | null
          no_pintxo_reason: string | null
          pintxos_count: number
          presentation_mode: string | null
          is_submitter: boolean
          registration_id: string | null
          photo_url: string | null
          id: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          edition_id: string
          email?: string | null
          full_name: string
          first_name?: string | null
          last_name?: string | null
          dietary_notes?: string | null
          no_pintxo_reason?: string | null
          pintxos_count?: number
          presentation_mode?: string | null
          is_submitter?: boolean
          registration_id?: string | null
          photo_url?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          edition_id?: string
          email?: string | null
          full_name?: string
          first_name?: string | null
          last_name?: string | null
          dietary_notes?: string | null
          no_pintxo_reason?: string | null
          pintxos_count?: number
          presentation_mode?: string | null
          is_submitter?: boolean
          registration_id?: string | null
          photo_url?: string | null
          id?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          edition_id: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          edition_id: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          edition_id?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      contest_settings: {
        Row: {
          contest_name: string
          created_at: string
          id: string
          results_published: boolean
          updated_at: string
          voting_open: boolean
        }
        Insert: {
          contest_name?: string
          created_at?: string
          id?: string
          results_published?: boolean
          updated_at?: string
          voting_open?: boolean
        }
        Update: {
          contest_name?: string
          created_at?: string
          id?: string
          results_published?: boolean
          updated_at?: string
          voting_open?: boolean
        }
        Relationships: []
      }
      dishes: {
        Row: {
          author: string
          created_at: string
          description: string | null
          edition_id: string
          id: string
          image_url: string | null
          name: string
          team_id: string | null
          updated_at: string
        }
        Insert: {
          author: string
          created_at?: string
          description?: string | null
          edition_id: string
          id?: string
          image_url?: string | null
          name: string
          team_id?: string | null
          updated_at?: string
        }
        Update: {
          author?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          team_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dishes_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "participant_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_team_members: {
        Row: {
          attendee_id: string
          created_at: string
          id: string
          team_id: string
        }
        Insert: {
          attendee_id: string
          created_at?: string
          id?: string
          team_id: string
        }
        Update: {
          attendee_id?: string
          created_at?: string
          id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_team_members_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "participant_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_teams: {
        Row: {
          created_at: string
          edition_id: string
          id: string
          team_number: number
          title: string
          planned_pintxos_count: number
          notes: string | null
          photo_url: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          edition_id: string
          id?: string
          team_number?: number | null
          title: string
          planned_pintxos_count?: number
          notes?: string | null
          photo_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          edition_id?: string
          id?: string
          team_number?: number | null
          title?: string
          planned_pintxos_count?: number
          notes?: string | null
          photo_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      suggestions: {
        Row: {
          body: string
          created_at: string
          id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      edition_registration_secrets: {
        Row: {
          edition_id: string
          code: string
          updated_at: string
        }
        Insert: {
          edition_id: string
          code: string
          updated_at?: string
        }
        Update: {
          edition_id?: string
          code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "edition_registration_secrets_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: true
            referencedRelation: "editions"
            referencedColumns: ["id"]
          },
        ]
      }
      bases_content: {
        Row: {
          locale: string
          title: string
          lead: string
          body: string
          map_query: string
          updated_at: string
        }
        Insert: {
          locale: string
          title: string
          lead?: string
          body?: string
          map_query?: string
          updated_at?: string
        }
        Update: {
          locale?: string
          title?: string
          lead?: string
          body?: string
          map_query?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          id: string
          edition_id: string
          first_name: string
          last_name: string
          full_name: string
          email: string
          phone: string | null
          presentation_mode: string
          group_members: Json
          pintxos_count: number
          no_pintxo_reason: string | null
          organization: string | null
          attendance_status: string | null
          brings_dish: boolean | null
          team_name: string | null
          guests_count: number | null
          dietary_notes: string | null
          notes: string | null
          photo_url: string | null
          status: string
          attendee_id: string | null
          team_id: string | null
          review_notes: string | null
          reviewed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          edition_id: string
          first_name: string
          last_name: string
          full_name: string
          email: string
          phone?: string | null
          presentation_mode?: string
          group_members?: Json
          pintxos_count?: number
          no_pintxo_reason?: string | null
          organization?: string | null
          attendance_status?: string | null
          brings_dish?: boolean | null
          team_name?: string | null
          guests_count?: number | null
          dietary_notes?: string | null
          notes?: string | null
          photo_url?: string | null
          status?: string
          attendee_id?: string | null
          team_id?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          edition_id?: string
          first_name?: string
          last_name?: string
          full_name?: string
          email?: string
          phone?: string | null
          presentation_mode?: string
          group_members?: Json
          pintxos_count?: number
          no_pintxo_reason?: string | null
          organization?: string | null
          attendance_status?: string | null
          brings_dish?: boolean | null
          team_name?: string | null
          guests_count?: number | null
          dietary_notes?: string | null
          notes?: string | null
          photo_url?: string | null
          status?: string
          attendee_id?: string | null
          team_id?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_registrations_edition_id_fkey"
            columns: ["edition_id"]
            isOneToOne: false
            referencedRelation: "editions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_registrations_attendee_id_fkey"
            columns: ["attendee_id"]
            isOneToOne: false
            referencedRelation: "attendees"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vote_adjustments: {
        Row: {
          category_id: string
          created_at: string
          delta: number
          dish_id: string
          edition_id: string
          id: string
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          delta?: number
          dish_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          delta?: number
          dish_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vote_adjustments_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vote_adjustments_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
        ]
      }
      votes: {
        Row: {
          access_code_id: string
          category_id: string
          created_at: string
          dish_id: string
          edition_id: string
          id: string
          liked: boolean
        }
        Insert: {
          access_code_id: string
          category_id: string
          created_at?: string
          dish_id: string
          edition_id: string
          id?: string
          liked: boolean
        }
        Update: {
          access_code_id?: string
          category_id?: string
          created_at?: string
          dish_id?: string
          id?: string
          liked?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "votes_access_code_id_fkey"
            columns: ["access_code_id"]
            isOneToOne: false
            referencedRelation: "access_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_dish_id_fkey"
            columns: ["dish_id"]
            isOneToOne: false
            referencedRelation: "dishes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_vote_delta: {
        Args: { _category_id: string; _delta: number; _dish_id: string }
        Returns: number
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      verify_registration_access: {
        Args: { p_edition_id: string; p_code: string }
        Returns: boolean
      }
      submit_event_registration: {
        Args: {
          p_edition_id: string
          p_access_code: string
          p_first_name: string
          p_last_name: string
          p_email: string
          p_phone: string | null
          p_presentation_mode: string
          p_group_members: Json
          p_pintxos_count: number
          p_no_pintxo_reason: string | null
          p_dietary_notes: string | null
          p_notes: string | null
          p_photo_url?: string | null
        }
        Returns: string
      }
      accept_event_registration: {
        Args: { p_registration_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin"],
    },
  },
} as const
