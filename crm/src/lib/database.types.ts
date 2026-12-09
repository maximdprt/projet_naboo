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
      agent_actions: {
        Row: {
          action_id: number
          agent: string
          amount: number
          company_id: number | null
          created_at: string
          detail: string | null
          requires_human_yes: boolean
          status: string
          ticket_id: number | null
          type: string
          validated_at: string | null
          validated_by: string | null
        }
        ComputedFields: never
        Insert: {
          action_id?: number
          agent?: string
          amount?: number
          company_id?: number | null
          created_at?: string
          detail?: string | null
          requires_human_yes?: boolean
          status?: string
          ticket_id?: number | null
          type?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          action_id?: number
          agent?: string
          amount?: number
          company_id?: number | null
          created_at?: string
          detail?: string | null
          requires_human_yes?: boolean
          status?: string
          ticket_id?: number | null
          type?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_actions_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_actions_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["ticket_id"]
          },
        ]
      }
      astreinte: {
        Row: {
          astreinte_id: number
          email: string
          ends_at: string
          full_name: string
          phone: string
          region: string
          slack_user_id: string | null
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          astreinte_id?: number
          email: string
          ends_at: string
          full_name: string
          phone: string
          region?: string
          slack_user_id?: string | null
          starts_at: string
        }
        Update: {
          astreinte_id?: number
          email?: string
          ends_at?: string
          full_name?: string
          phone?: string
          region?: string
          slack_user_id?: string | null
          starts_at?: string
        }
        Relationships: []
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
          best_channel: string | null
          buying_committee: string | null
          call_opener: string | null
          company_id: number | null
          company_name: string | null
          converted_contact_id: number | null
          country: string | null
          created_at: string
          data_completeness: number | null
          data_issues: string | null
          description_leads: string | null
          duplicate_of: number | null
          email: string | null
          email_valid: boolean | null
          employees: number | null
          first_name: string | null
          first_response_at: string | null
          fit_score: number | null
          gap_to_p1: string | null
          identity_verified: boolean | null
          industry: string | null
          intent_score: number | null
          job_title: string | null
          last_name: string | null
          lead_id: number
          lead_score: number | null
          next_action: string | null
          next_action_: string | null
          nurture_track: string | null
          owner_id: string | null
          persona: string | null
          phone: string | null
          potential_revenue: number | null
          potential_tier: string | null
          potential_volume: number | null
          priority: string | null
          qualification_questions: string | null
          score_breakdown: Json | null
          score_confidence: string | null
          score_details: string | null
          score_reason: string | null
          segment: string | null
          source: string | null
          status: string
          stock_index: string | null
          subsidiary_country: string | null
          score_lead: {
            best_channel: string | null
            buying_committee: string | null
            call_opener: string | null
            company_id: number | null
            company_name: string | null
            converted_contact_id: number | null
            country: string | null
            created_at: string
            data_completeness: number | null
            data_issues: string | null
            description_leads: string | null
            duplicate_of: number | null
            email: string | null
            email_valid: boolean | null
            employees: number | null
            first_name: string | null
            first_response_at: string | null
            fit_score: number | null
            gap_to_p1: string | null
            identity_verified: boolean | null
            industry: string | null
            intent_score: number | null
            job_title: string | null
            last_name: string | null
            lead_id: number
            lead_score: number | null
            next_action: string | null
            next_action_: string | null
            nurture_track: string | null
            owner_id: string | null
            persona: string | null
            phone: string | null
            potential_revenue: number | null
            potential_tier: string | null
            potential_volume: number | null
            priority: string | null
            qualification_questions: string | null
            score_breakdown: Json | null
            score_confidence: string | null
            score_details: string | null
            score_reason: string | null
            segment: string | null
            source: string | null
            status: string
            stock_index: string | null
            subsidiary_country: string | null
          } | null
        }
        ComputedFields: "score_lead"
        Insert: {
          best_channel?: string | null
          buying_committee?: string | null
          call_opener?: string | null
          company_id?: number | null
          company_name?: string | null
          converted_contact_id?: number | null
          country?: string | null
          created_at?: string
          data_completeness?: number | null
          data_issues?: string | null
          description_leads?: string | null
          duplicate_of?: number | null
          email?: string | null
          email_valid?: boolean | null
          employees?: number | null
          first_name?: string | null
          first_response_at?: string | null
          fit_score?: number | null
          gap_to_p1?: string | null
          identity_verified?: boolean | null
          industry?: string | null
          intent_score?: number | null
          job_title?: string | null
          last_name?: string | null
          lead_id?: number
          lead_score?: number | null
          next_action?: string | null
          next_action_?: string | null
          nurture_track?: string | null
          owner_id?: string | null
          persona?: string | null
          phone?: string | null
          potential_revenue?: number | null
          potential_tier?: string | null
          potential_volume?: number | null
          priority?: string | null
          qualification_questions?: string | null
          score_breakdown?: Json | null
          score_confidence?: string | null
          score_details?: string | null
          score_reason?: string | null
          segment?: string | null
          source?: string | null
          status?: string
          stock_index?: string | null
          subsidiary_country?: string | null
        }
        Update: {
          best_channel?: string | null
          buying_committee?: string | null
          call_opener?: string | null
          company_id?: number | null
          company_name?: string | null
          converted_contact_id?: number | null
          country?: string | null
          created_at?: string
          data_completeness?: number | null
          data_issues?: string | null
          description_leads?: string | null
          duplicate_of?: number | null
          email?: string | null
          email_valid?: boolean | null
          employees?: number | null
          first_name?: string | null
          first_response_at?: string | null
          fit_score?: number | null
          gap_to_p1?: string | null
          identity_verified?: boolean | null
          industry?: string | null
          intent_score?: number | null
          job_title?: string | null
          last_name?: string | null
          lead_id?: number
          lead_score?: number | null
          next_action?: string | null
          next_action_?: string | null
          nurture_track?: string | null
          owner_id?: string | null
          persona?: string | null
          phone?: string | null
          potential_revenue?: number | null
          potential_tier?: string | null
          potential_volume?: number | null
          priority?: string | null
          qualification_questions?: string | null
          score_breakdown?: Json | null
          score_confidence?: string | null
          score_details?: string | null
          score_reason?: string | null
          segment?: string | null
          source?: string | null
          status?: string
          stock_index?: string | null
          subsidiary_country?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_converted_contact_id_fkey"
            columns: ["converted_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["contact_id"]
          },
          {
            foreignKeyName: "leads_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
          },
          {
            foreignKeyName: "leads_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "v_leads_chauds"
            referencedColumns: ["lead_id"]
          },
        ]
      }
      scoring_rules: {
        Row: {
          category: string
          label: string | null
          persona: string | null
          points: number
          rule_id: number
          value: string
        }
        ComputedFields: never
        Insert: {
          category: string
          label?: string | null
          persona?: string | null
          points: number
          rule_id?: never
          value: string
        }
        Update: {
          category?: string
          label?: string | null
          persona?: string | null
          points?: number
          rule_id?: never
          value?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          category: string | null
          channel: string
          company_id: number | null
          contact_id: number | null
          csat: number | null
          csat_asked_at: string | null
          csat_at: string | null
          csat_token: string
          escalated_at: string | null
          escalated_to: string | null
          escalation_channels: string | null
          event_id: number | null
          first_response_at: string | null
          from_email: string | null
          from_name: string | null
          is_repeat: boolean
          is_sample: boolean
          kam_notified_at: string | null
          language: string | null
          message: string
          money_requested: boolean
          received_at: string
          reply_text: string | null
          resolution_note: string | null
          resolved_at: string | null
          severity: string | null
          summary: string | null
          ticket_id: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          channel?: string
          company_id?: number | null
          contact_id?: number | null
          csat?: number | null
          csat_asked_at?: string | null
          csat_at?: string | null
          csat_token?: string
          escalated_at?: string | null
          escalated_to?: string | null
          escalation_channels?: string | null
          event_id?: number | null
          first_response_at?: string | null
          from_email?: string | null
          from_name?: string | null
          is_repeat?: boolean
          is_sample?: boolean
          kam_notified_at?: string | null
          language?: string | null
          message: string
          money_requested?: boolean
          received_at?: string
          reply_text?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          severity?: string | null
          summary?: string | null
          ticket_id?: number
        }
        Update: {
          category?: string | null
          channel?: string
          company_id?: number | null
          contact_id?: number | null
          csat?: number | null
          csat_asked_at?: string | null
          csat_at?: string | null
          csat_token?: string
          escalated_at?: string | null
          escalated_to?: string | null
          escalation_channels?: string | null
          event_id?: number | null
          first_response_at?: string | null
          from_email?: string | null
          from_name?: string | null
          is_repeat?: boolean
          is_sample?: boolean
          kam_notified_at?: string | null
          language?: string | null
          message?: string
          money_requested?: boolean
          received_at?: string
          reply_text?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          severity?: string | null
          summary?: string | null
          ticket_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["contact_id"]
          },
          {
            foreignKeyName: "support_tickets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
        ]
      }
      team_members: {
        Row: {
          active: boolean
          created_at: string
          email: string
          full_name: string | null
          role: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          full_name?: string | null
          role?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          full_name?: string | null
          role?: string
        }
        Relationships: []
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
      v_leads_chauds: {
        Row: {
          best_channel: string | null
          buying_committee: string | null
          call_opener: string | null
          company_name: string | null
          description_leads: string | null
          echeance_statut: string | null
          email: string | null
          first_name: string | null
          fit_score: number | null
          gap_to_p1: string | null
          industry: string | null
          intent_score: number | null
          job_title: string | null
          last_name: string | null
          lead_id: number | null
          lead_score: number | null
          minutes_depuis_arrivee: number | null
          next_action: string | null
          next_action_: string | null
          persona: string | null
          phone: string | null
          potential_revenue: number | null
          potential_tier: string | null
          priority: string | null
          qualification_questions: string | null
          rang: number | null
          rang_region: number | null
          region: string | null
          responsable: string | null
          score_confidence: string | null
          score_reason: string | null
          segment: string | null
          source: string | null
          status: string | null
          stock_index: string | null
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
      v_support_a_traiter: {
        Row: {
          actions_a_valider: number | null
          category: string | null
          channel: string | null
          compte: string | null
          escalated_to: string | null
          etat: string | null
          from_email: string | null
          from_name: string | null
          is_repeat: boolean | null
          is_sample: boolean | null
          minutes_escalade: number | null
          minutes_premiere_reponse: number | null
          money_requested: boolean | null
          nuit_ou_weekend: boolean | null
          received_at: string | null
          responsable_compte: string | null
          severity: string | null
          summary: string | null
          ticket_id: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_support_kpi: {
        Row: {
          actions_a_valider: number | null
          actions_argent: number | null
          argent_sans_oui_humain: number | null
          contient_exemples: boolean | null
          delai_median_minutes: number | null
          delai_median_nuit_minutes: number | null
          notes_recues: number | null
          pct_repondu_15_min: number | null
          pct_urgents_escalades_15_min: number | null
          periode: string | null
          reclamations: number | null
          reclamations_nuit_ou_weekend: number | null
          sans_reponse: number | null
          satisfaction_moyenne: number | null
          urgents: number | null
          urgents_escalades_15_min: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      v_support_tickets: {
        Row: {
          category: string | null
          channel: string | null
          company_id: number | null
          compte: string | null
          contact_id: number | null
          csat: number | null
          csat_asked_at: string | null
          csat_at: string | null
          csat_token: string | null
          escalated_at: string | null
          escalated_to: string | null
          escalation_channels: string | null
          etat: string | null
          event_id: number | null
          first_response_at: string | null
          from_email: string | null
          from_name: string | null
          is_repeat: boolean | null
          is_sample: boolean | null
          kam_notified_at: string | null
          language: string | null
          message: string | null
          minutes_escalade: number | null
          minutes_premiere_reponse: number | null
          money_requested: boolean | null
          nuit_ou_weekend: boolean | null
          received_at: string | null
          reply_text: string | null
          repondu_15_min: boolean | null
          resolution_note: string | null
          resolved_at: string | null
          responsable_compte: string | null
          severity: string | null
          summary: string | null
          ticket_id: number | null
          urgent_escalade_15_min: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      astreinte_en_cours: {
        Args: { p_at?: string; p_region?: string }
        Returns: {
          astreinte_id: number
          email: string
          ends_at: string
          full_name: string
          phone: string
          region: string
          slack_user_id: string | null
          starts_at: string
        }[]
      }
      gravite_reclamation: {
        Args: { p_category: string; p_heures_avant_evenement: number }
        Returns: string
      }
      is_team_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      region_astreinte: { Args: { p_pays: string }; Returns: string }
      rescore_leads: { Args: Record<PropertyKey, never>; Returns: number }
      score_lead: {
        Args: {
          l: Omit<
            Database["public"]["Tables"]["leads"]["Row"],
            Database["public"]["Tables"]["leads"]["ComputedFields"]
          >
        }
        Returns: {
          best_channel: string | null
          buying_committee: string | null
          call_opener: string | null
          company_id: number | null
          company_name: string | null
          converted_contact_id: number | null
          country: string | null
          created_at: string
          data_completeness: number | null
          data_issues: string | null
          description_leads: string | null
          duplicate_of: number | null
          email: string | null
          email_valid: boolean | null
          employees: number | null
          first_name: string | null
          first_response_at: string | null
          fit_score: number | null
          gap_to_p1: string | null
          identity_verified: boolean | null
          industry: string | null
          intent_score: number | null
          job_title: string | null
          last_name: string | null
          lead_id: number
          lead_score: number | null
          next_action: string | null
          next_action_: string | null
          nurture_track: string | null
          owner_id: string | null
          persona: string | null
          phone: string | null
          potential_revenue: number | null
          potential_tier: string | null
          potential_volume: number | null
          priority: string | null
          qualification_questions: string | null
          score_breakdown: Json | null
          score_confidence: string | null
          score_details: string | null
          score_reason: string | null
          segment: string | null
          source: string | null
          status: string
          stock_index: string | null
          subsidiary_country: string | null
        }
        SetofOptions: {
          from: "leads"
          to: "leads"
          isOneToOne: true
          isSetofReturn: false
        }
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
