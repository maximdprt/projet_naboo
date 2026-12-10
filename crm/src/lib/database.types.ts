// Généré depuis la base Supabase (generate_typescript_types), le 9 décembre 2026 après les migrations du studio des agents. Ne pas modifier à la main.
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
          action: string | null
          action_id: number
          agent: string
          amount: number
          company_id: number | null
          created_at: string
          deal_id: number | null
          decided_at: string | null
          decided_by: string | null
          detail: string | null
          details: Json | null
          latency_ms: number | null
          lead_id: number | null
          requires_human_yes: boolean
          status: string
          ticket_id: number | null
          tokens: number | null
          type: string
          validated_at: string | null
          validated_by: string | null
        }
        Insert: {
          action?: string | null
          action_id?: number
          agent?: string
          amount?: number
          company_id?: number | null
          created_at?: string
          deal_id?: number | null
          decided_at?: string | null
          decided_by?: string | null
          detail?: string | null
          details?: Json | null
          latency_ms?: number | null
          lead_id?: number | null
          requires_human_yes?: boolean
          status?: string
          ticket_id?: number | null
          tokens?: number | null
          type?: string
          validated_at?: string | null
          validated_by?: string | null
        }
        Update: {
          action?: string | null
          action_id?: number
          agent?: string
          amount?: number
          company_id?: number | null
          created_at?: string
          deal_id?: number | null
          decided_at?: string | null
          decided_by?: string | null
          detail?: string | null
          details?: Json | null
          latency_ms?: number | null
          lead_id?: number | null
          requires_human_yes?: boolean
          status?: string
          ticket_id?: number | null
          tokens?: number | null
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
            foreignKeyName: "agent_actions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["deal_id"]
          },
          {
            foreignKeyName: "agent_actions_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["email"]
          },
          {
            foreignKeyName: "agent_actions_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["lead_id"]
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
      agent_test_cases: {
        Row: {
          actif: boolean
          agent_slug: string
          attendu: Json
          cas_id: number
          critique: boolean
          entree: Json
          numero: number
          situation: string
        }
        Insert: {
          actif?: boolean
          agent_slug: string
          attendu: Json
          cas_id?: never
          critique?: boolean
          entree: Json
          numero: number
          situation: string
        }
        Update: {
          actif?: boolean
          agent_slug?: string
          attendu?: Json
          cas_id?: never
          critique?: boolean
          entree?: Json
          numero?: number
          situation?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_test_cases_agent_slug_fkey"
            columns: ["agent_slug"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["slug"]
          },
        ]
      }
      agent_test_runs: {
        Row: {
          cas_id: number | null
          config_essayee: Json | null
          ecarts: Json | null
          entree: Json | null
          erreur: string | null
          jetons: number | null
          lance_le: string
          lance_par: string | null
          latence_ms: number | null
          mode: string
          reussi: boolean | null
          run_id: number
          sortie: Json | null
          verification: Json | null
          version_id: number | null
        }
        Insert: {
          cas_id?: number | null
          config_essayee?: Json | null
          ecarts?: Json | null
          entree?: Json | null
          erreur?: string | null
          jetons?: number | null
          lance_le?: string
          lance_par?: string | null
          latence_ms?: number | null
          mode: string
          reussi?: boolean | null
          run_id?: never
          sortie?: Json | null
          verification?: Json | null
          version_id?: number | null
        }
        Update: {
          cas_id?: number | null
          config_essayee?: Json | null
          ecarts?: Json | null
          entree?: Json | null
          erreur?: string | null
          jetons?: number | null
          lance_le?: string
          lance_par?: string | null
          latence_ms?: number | null
          mode?: string
          reussi?: boolean | null
          run_id?: never
          sortie?: Json | null
          verification?: Json | null
          version_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_test_runs_cas_id_fkey"
            columns: ["cas_id"]
            isOneToOne: false
            referencedRelation: "agent_test_cases"
            referencedColumns: ["cas_id"]
          },
          {
            foreignKeyName: "agent_test_runs_lance_par_fkey"
            columns: ["lance_par"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["email"]
          },
          {
            foreignKeyName: "agent_test_runs_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "agent_versions"
            referencedColumns: ["version_id"]
          },
        ]
      }
      agent_versions: {
        Row: {
          agent_slug: string
          config: Json
          config_modifiee_le: string
          cree_le: string
          cree_par: string | null
          note: string | null
          numero: number
          publiee_le: string | null
          publiee_par: string | null
          resultat_tests: Json | null
          statut: string
          version_id: number
        }
        Insert: {
          agent_slug: string
          config: Json
          config_modifiee_le?: string
          cree_le?: string
          cree_par?: string | null
          note?: string | null
          numero: number
          publiee_le?: string | null
          publiee_par?: string | null
          resultat_tests?: Json | null
          statut?: string
          version_id?: never
        }
        Update: {
          agent_slug?: string
          config?: Json
          config_modifiee_le?: string
          cree_le?: string
          cree_par?: string | null
          note?: string | null
          numero?: number
          publiee_le?: string | null
          publiee_par?: string | null
          resultat_tests?: Json | null
          statut?: string
          version_id?: never
        }
        Relationships: [
          {
            foreignKeyName: "agent_versions_agent_slug_fkey"
            columns: ["agent_slug"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["slug"]
          },
          {
            foreignKeyName: "agent_versions_cree_par_fkey"
            columns: ["cree_par"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["email"]
          },
          {
            foreignKeyName: "agent_versions_publiee_par_fkey"
            columns: ["publiee_par"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["email"]
          },
        ]
      }
      agents: {
        Row: {
          beneficiaires: string[] | null
          created_at: string
          donnees_crm: string | null
          donnees_externes: string | null
          famille: string
          kpis: Json
          metrique: string | null
          nom: string
          nom_journal: string
          ou_on_le_voit: string | null
          owner_email: string | null
          preuve_3_4_mois: string | null
          probleme: string | null
          slug: string
          statut: string
          updated_at: string
          version_publiee_id: number | null
        }
        Insert: {
          beneficiaires?: string[] | null
          created_at?: string
          donnees_crm?: string | null
          donnees_externes?: string | null
          famille: string
          kpis?: Json
          metrique?: string | null
          nom: string
          nom_journal: string
          ou_on_le_voit?: string | null
          owner_email?: string | null
          preuve_3_4_mois?: string | null
          probleme?: string | null
          slug: string
          statut?: string
          updated_at?: string
          version_publiee_id?: number | null
        }
        Update: {
          beneficiaires?: string[] | null
          created_at?: string
          donnees_crm?: string | null
          donnees_externes?: string | null
          famille?: string
          kpis?: Json
          metrique?: string | null
          nom?: string
          nom_journal?: string
          ou_on_le_voit?: string | null
          owner_email?: string | null
          preuve_3_4_mois?: string | null
          probleme?: string | null
          slug?: string
          statut?: string
          updated_at?: string
          version_publiee_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agents_owner_email_fkey"
            columns: ["owner_email"]
            isOneToOne: false
            referencedRelation: "team_members"
            referencedColumns: ["email"]
          },
          {
            foreignKeyName: "agents_version_publiee_fk"
            columns: ["version_publiee_id"]
            isOneToOne: false
            referencedRelation: "agent_versions"
            referencedColumns: ["version_id"]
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
      couts_acquisition: {
        Row: {
          mois: string
          montant: number
          nature: string
          pays: string
        }
        Insert: {
          mois: string
          montant: number
          nature: string
          pays: string
        }
        Update: {
          mois?: string
          montant?: number
          nature?: string
          pays?: string
        }
        Relationships: []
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
          data_issues: string | null
          email: string | null
          employees: number | null
          first_name: string | null
          first_response_at: string | null
          job_title: string | null
          last_name: string | null
          lead_id: number
          lead_score: number | null
          owner_id: string | null
          phone: string | null
          priority: string | null
          score_reason: string | null
          source: string | null
          status: string
          stock_index: string | null
          subsidiary_country: string | null
        }
        Insert: {
          company_name?: string | null
          converted_contact_id?: number | null
          country?: string | null
          created_at?: string
          data_issues?: string | null
          email?: string | null
          employees?: number | null
          first_name?: string | null
          first_response_at?: string | null
          job_title?: string | null
          last_name?: string | null
          lead_id?: number
          lead_score?: number | null
          owner_id?: string | null
          phone?: string | null
          priority?: string | null
          score_reason?: string | null
          source?: string | null
          status?: string
          stock_index?: string | null
          subsidiary_country?: string | null
        }
        Update: {
          company_name?: string | null
          converted_contact_id?: number | null
          country?: string | null
          created_at?: string
          data_issues?: string | null
          email?: string | null
          employees?: number | null
          first_name?: string | null
          first_response_at?: string | null
          job_title?: string | null
          last_name?: string | null
          lead_id?: number
          lead_score?: number | null
          owner_id?: string | null
          phone?: string | null
          priority?: string | null
          score_reason?: string | null
          source?: string | null
          status?: string
          stock_index?: string | null
          subsidiary_country?: string | null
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
      modeles_autorises: {
        Row: {
          actif: boolean
          description: string | null
          fournisseur: string
          modele: string
        }
        Insert: {
          actif?: boolean
          description?: string | null
          fournisseur: string
          modele: string
        }
        Update: {
          actif?: boolean
          description?: string | null
          fournisseur?: string
          modele?: string
        }
        Relationships: []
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
      v_activation_par_groupe: {
        Row: {
          ca_12_mois: number | null
          ca_annuel_contrat: number | null
          date_signature: string | null
          groupe: string | null
          groupe_id: number | null
          kam: string | null
          ltv_3_ans: number | null
          pays_couverts: string | null
          taux_capture_pct: number | null
        }
        Relationships: []
      }
      v_agent4_deals_ouverts: {
        Row: {
          amount: number | null
          company_id: number | null
          compte: string | null
          deal_id: number | null
          derniere_activite: string | null
          jours_sans_activite: number | null
          owner_id: string | null
          probability: number | null
          stage: string | null
          type: string | null
          valeur_ponderee: number | null
        }
        Relationships: []
      }
      v_agents_tableau: {
        Row: {
          brouillon_id: number | null
          brouillon_numero: number | null
          dernier_test: Json | null
          dernier_test_version: number | null
          derniere_execution: string | null
          famille: string | null
          kpi_resultat_cible: string | null
          kpi_resultat_nom: string | null
          kpi_resultat_unite: string | null
          kpi_resultat_valeur: number | null
          nom: string | null
          nom_journal: string | null
          owner_email: string | null
          owner_nom: string | null
          propositions_7j: number | null
          propositions_a_valider: number | null
          publiee_le: string | null
          publiee_par: string | null
          publiee_par_nom: string | null
          slug: string | null
          statut: string | null
          version_publiee_id: number | null
          version_publiee_numero: number | null
        }
        Relationships: []
      }
      v_combien_on_signe_31_decembre: {
        Row: {
          deals: number | null
          montant_brut: number | null
          montant_pondere: number | null
          type_de_deal: string | null
        }
        Relationships: []
      }
      v_config_publiee: {
        Row: {
          agent_slug: string | null
          config: Json | null
          nom_journal: string | null
          numero: number | null
          statut_agent: string | null
          version_id: number | null
        }
        Relationships: []
      }
      v_kpi_activation_des_contrats: {
        Row: {
          actions_acceptees_pct_30j: number | null
          groupes_sous_contrat: number | null
          ltv_moyenne_3_ans: number | null
          taux_capture_pct: number | null
        }
        Relationships: []
      }
      v_kpi_agents_hebdo: {
        Row: {
          agent_slug: string | null
          kpi: string | null
          semaine: string | null
          valeur: number | null
        }
        Relationships: []
      }
      v_kpi_compte_rendu: {
        Row: {
          deals_dormants: number | null
          deals_dormants_pct: number | null
          rdv_avec_prochaine_action_pct_30j: number | null
          valeur_ponderee_dormante: number | null
          valides_sans_correction_pct_30j: number | null
        }
        Relationships: []
      }
      v_leads_chauds: {
        Row: {
          company_name: string | null
          email: string | null
          first_name: string | null
          job_title: string | null
          last_name: string | null
          lead_id: number | null
          lead_score: number | null
          minutes_depuis_arrivee: number | null
          phone: string | null
          priority: string | null
          rang: number | null
          rang_region: number | null
          region: string | null
          responsable: string | null
          score_reason: string | null
          source: string | null
          status: string | null
          stock_index: string | null
        }
        Relationships: []
      }
      v_leads_tries: {
        Row: {
          a_scorer: boolean | null
          company_name: string | null
          created_at: string | null
          data_issues: string | null
          email: string | null
          employees: number | null
          first_name: string | null
          job_title: string | null
          last_name: string | null
          lead_id: number | null
          lead_score: number | null
          phone: string | null
          priority: string | null
          rang: number | null
          region: string | null
          responsable: string | null
          score_reason: string | null
          source: string | null
          status: string | null
          stock_index: string | null
        }
        Relationships: []
      }
      v_requetes_kpis: {
        Row: {
          requete: string | null
          vue: string | null
        }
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
      email_membre: { Args: Record<PropertyKey, never>; Returns: string }
      enregistrer_resultat_tests: { Args: { p_version_id: number }; Returns: Json }
      est_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      gravite_reclamation: { Args: { p_category: string; p_heures_avant_evenement: number }; Returns: string }
      is_team_member: { Args: Record<PropertyKey, never>; Returns: boolean }
      peut_modifier_agent: { Args: { p_slug: string }; Returns: boolean }
      publier_version: { Args: { p_version_id: number }; Returns: undefined }
      region_astreinte: { Args: { p_pays: string }; Returns: string }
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

export const Constants = {
  public: {
    Enums: {},
  },
} as const
