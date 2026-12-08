// Généré depuis la base Supabase (generate_typescript_types). Ne pas modifier à la main.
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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          activity_id: number
          company_id: number | null
          contact_id: number | null
          deal_id: number | null
          done_by: string | null
          next_action_at: string | null
          note: string | null
          occurred_at: string
          type: string
        }
        ComputedFields: never
        Insert: {
          activity_id?: number
          company_id?: number | null
          contact_id?: number | null
          deal_id?: number | null
          done_by?: string | null
          next_action_at?: string | null
          note?: string | null
          occurred_at?: string
          type?: string
        }
        Update: {
          activity_id?: number
          company_id?: number | null
          contact_id?: number | null
          deal_id?: number | null
          done_by?: string | null
          next_action_at?: string | null
          note?: string | null
          occurred_at?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["contact_id"]
          },
          {
            foreignKeyName: "activities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      companies: {
        Row: {
          filiale: number | null
          id: number
          nb_employee: number | null
          nom: string
          owner_id: string | null
          pays: string | null
          secteur: string | null
          siret_ein: string | null
          statut: string
          type: string
        }
        ComputedFields: never
        Insert: {
          filiale?: number | null
          id?: number
          nb_employee?: number | null
          nom: string
          owner_id?: string | null
          pays?: string | null
          secteur?: string | null
          siret_ein?: string | null
          statut?: string
          type?: string
        }
        Update: {
          filiale?: number | null
          id?: number
          nb_employee?: number | null
          nom?: string
          owner_id?: string | null
          pays?: string | null
          secteur?: string | null
          siret_ein?: string | null
          statut?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "companies_filiale_fkey"
            columns: ["filiale"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: number | null
          contact_id: number
          created_at: string
          email: string | null
          first_name: string | null
          is_decision_maker: boolean
          job_title: string | null
          last_name: string | null
          lifecycle_stage: string
          source: string | null
        }
        ComputedFields: never
        Insert: {
          company_id?: number | null
          contact_id?: number
          created_at?: string
          email?: string | null
          first_name?: string | null
          is_decision_maker?: boolean
          job_title?: string | null
          last_name?: string | null
          lifecycle_stage?: string
          source?: string | null
        }
        Update: {
          company_id?: number | null
          contact_id?: number
          created_at?: string
          email?: string | null
          first_name?: string | null
          is_decision_maker?: boolean
          job_title?: string | null
          last_name?: string | null
          lifecycle_stage?: string
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          amount: number | null
          close_date: string | null
          company_id: number | null
          contact_id: number | null
          countries_covered: string | null
          deal_id: number
          lost_reason: string | null
          probability: number | null
          stage: string
          type: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          close_date?: string | null
          company_id?: number | null
          contact_id?: number | null
          countries_covered?: string | null
          deal_id?: number
          lost_reason?: string | null
          probability?: number | null
          stage?: string
          type?: string
        }
        Update: {
          amount?: number | null
          close_date?: string | null
          company_id?: number | null
          contact_id?: number | null
          countries_covered?: string | null
          deal_id?: number
          lost_reason?: string | null
          probability?: number | null
          stage?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "deals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["contact_id"]
          },
        ]
      }
      events: {
        Row: {
          amount_booked: number
          company_id: number | null
          csat: number | null
          deal_id: number | null
          event_date: string
          event_id: number
          participants: number | null
          revenue: number | null
          status: string
          venue_country: string | null
        }
        ComputedFields: never
        Insert: {
          amount_booked: number
          company_id?: number | null
          csat?: number | null
          deal_id?: number | null
          event_date: string
          event_id?: number
          participants?: number | null
          revenue?: never
          status?: string
          venue_country?: string | null
        }
        Update: {
          amount_booked?: number
          company_id?: number | null
          csat?: number | null
          deal_id?: number | null
          event_date?: string
          event_id?: number
          participants?: number | null
          revenue?: never
          status?: string
          venue_country?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["deal_id"]
          },
        ]
      }
      leads: {
        Row: {
          company_name: string | null
          converted_contact_id: number | null
          country: string | null
          created_at: string
          email: string | null
          first_response_at: string | null
          lead_id: number
          owner_id: string | null
          source: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          company_name?: string | null
          converted_contact_id?: number | null
          country?: string | null
          created_at?: string
          email?: string | null
          first_response_at?: string | null
          lead_id?: number
          owner_id?: string | null
          source?: string | null
          status?: string
        }
        Update: {
          company_name?: string | null
          converted_contact_id?: number | null
          country?: string | null
          created_at?: string
          email?: string | null
          first_response_at?: string | null
          lead_id?: number
          owner_id?: string | null
          source?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_converted_contact_id_fkey"
            columns: ["converted_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["contact_id"]
          },
        ]
      }
    }
    Views: {
      v_combien_on_signe_31_decembre: {
        Row: {
          deals: number | null
          montant_brut: number | null
          montant_pondere: number | null
          type_de_deal: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_qui_jappelle_cette_semaine: {
        Row: {
          compte: string | null
          contact: string | null
          echeance: string | null
          raison: string | null
          responsable: string | null
          valeur_ponderee: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
