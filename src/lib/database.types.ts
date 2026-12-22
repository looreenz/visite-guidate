
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "agency": {
                  Row: {
                    "alert_email": string | null,"alert_phone": string | null,"color": string,"created_at": string,"guide_name": string,"id": string,"languages": (string)[],"logo_path": string | null,"name": string,"slug": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alert_email"?: string | null,"alert_phone"?: string | null,"color"?: string,"created_at"?: string,"guide_name"?: string,"id"?: string,"languages"?: (string)[],"logo_path"?: string | null,"name": string,"slug": string,"updated_at"?: string
                  }
                  Update: {
                    "alert_email"?: string | null,"alert_phone"?: string | null,"color"?: string,"created_at"?: string,"guide_name"?: string,"id"?: string,"languages"?: (string)[],"logo_path"?: string | null,"name"?: string,"slug"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"agent": {
                  Row: {
                    "agency_id": string,"auth_user_id": string | null,"created_at": string,"email": string | null,"id": string,"name": string,"phone": string | null,"role": string,"slug": string | null,"updated_at": string,"whatsapp": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"auth_user_id"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name": string,"phone"?: string | null,"role"?: string,"slug"?: string | null,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Update: {
                    "agency_id"?: string,"auth_user_id"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string,"phone"?: string | null,"role"?: string,"slug"?: string | null,"updated_at"?: string,"whatsapp"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "agent_agency_id_fkey"
      columns: ["agency_id"]
isOneToOne: false
      referencedRelation: "agency"
      referencedColumns: ["id"]
    }
                  ]
                },"fact_sheet": {
                  Row: {
                    "agency_id": string,"availability": NonNullable<Json>,"created_at": string,"energy_class": string,"floor": NonNullable<Json>,"has_elevator": boolean,"heating": NonNullable<Json>,"id": string,"monthly_fees_amount": number | null,"monthly_fees_currency": string,"notes": NonNullable<Json>,"price_amount": number,"price_currency": string,"property_id": string,"rooms_count": number,"surface_m2": number,"updated_at": string,"verified_at": string | null,"verified_by": string | null,"year_built": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"availability": NonNullable<Json>,"created_at"?: string,"energy_class": string,"floor": NonNullable<Json>,"has_elevator": boolean,"heating": NonNullable<Json>,"id"?: string,"monthly_fees_amount"?: number | null,"monthly_fees_currency"?: string,"notes"?: NonNullable<Json>,"price_amount": number,"price_currency"?: string,"property_id": string,"rooms_count": number,"surface_m2": number,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null,"year_built"?: number | null
                  }
                  Update: {
                    "agency_id"?: string,"availability"?: NonNullable<Json>,"created_at"?: string,"energy_class"?: string,"floor"?: NonNullable<Json>,"has_elevator"?: boolean,"heating"?: NonNullable<Json>,"id"?: string,"monthly_fees_amount"?: number | null,"monthly_fees_currency"?: string,"notes"?: NonNullable<Json>,"price_amount"?: number,"price_currency"?: string,"property_id"?: string,"rooms_count"?: number,"surface_m2"?: number,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null,"year_built"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "fact_sheet_property_id_agency_id_fkey"
      columns: ["property_id","agency_id"]
isOneToOne: false
      referencedRelation: "property"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                },"lead": {
                  Row: {
                    "agency_id": string,"agent_id": string | null,"budget": string | null,"budget_max": number | null,"consent_at": string,"consent_text": string,"created_at": string,"email": string | null,"email_sent_at": string | null,"id": string,"language": string,"message": string | null,"mortgage": string | null,"must_sell": boolean | null,"name": string,"phone": string | null,"property_id": string,"score": number | null,"status": string,"summary": string | null,"timing": string | null,"updated_at": string,"visit_at": string | null,"visit_status": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"agent_id"?: string | null,"budget"?: string | null,"budget_max"?: number | null,"consent_at": string,"consent_text": string,"created_at"?: string,"email"?: string | null,"email_sent_at"?: string | null,"id"?: string,"language"?: string,"message"?: string | null,"mortgage"?: string | null,"must_sell"?: boolean | null,"name": string,"phone"?: string | null,"property_id": string,"score"?: number | null,"status"?: string,"summary"?: string | null,"timing"?: string | null,"updated_at"?: string,"visit_at"?: string | null,"visit_status"?: string | null
                  }
                  Update: {
                    "agency_id"?: string,"agent_id"?: string | null,"budget"?: string | null,"budget_max"?: number | null,"consent_at"?: string,"consent_text"?: string,"created_at"?: string,"email"?: string | null,"email_sent_at"?: string | null,"id"?: string,"language"?: string,"message"?: string | null,"mortgage"?: string | null,"must_sell"?: boolean | null,"name"?: string,"phone"?: string | null,"property_id"?: string,"score"?: number | null,"status"?: string,"summary"?: string | null,"timing"?: string | null,"updated_at"?: string,"visit_at"?: string | null,"visit_status"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lead_agent_stessa_agenzia"
      columns: ["agent_id","agency_id"]
isOneToOne: false
      referencedRelation: "agent"
      referencedColumns: ["id","agency_id"]
    },{
      foreignKeyName: "lead_property_id_agency_id_fkey"
      columns: ["property_id","agency_id"]
isOneToOne: false
      referencedRelation: "property"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                },"photo": {
                  Row: {
                    "agency_id": string,"caption": NonNullable<Json>,"created_at": string,"id": string,"is_cover": boolean,"position": number,"property_id": string,"room_id": string | null,"storage_path": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"caption"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_cover"?: boolean,"position"?: number,"property_id": string,"room_id"?: string | null,"storage_path": string,"updated_at"?: string
                  }
                  Update: {
                    "agency_id"?: string,"caption"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"is_cover"?: boolean,"position"?: number,"property_id"?: string,"room_id"?: string | null,"storage_path"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "photo_property_id_agency_id_fkey"
      columns: ["property_id","agency_id"]
isOneToOne: false
      referencedRelation: "property"
      referencedColumns: ["id","agency_id"]
    },{
      foreignKeyName: "photo_room_id_agency_id_fkey"
      columns: ["room_id","agency_id"]
isOneToOne: false
      referencedRelation: "room"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                },"property": {
                  Row: {
                    "address": string | null,"agency_id": string,"agent_id": string,"created_at": string,"id": string,"is_demo": boolean,"language": string,"locality": string,"overview": NonNullable<Json>,"overview_approved_at": string | null,"slug": string | null,"status": string,"suggested_questions": NonNullable<Json>,"title": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"agency_id": string,"agent_id": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"language"?: string,"locality": string,"overview"?: NonNullable<Json>,"overview_approved_at"?: string | null,"slug"?: string | null,"status"?: string,"suggested_questions"?: NonNullable<Json>,"title": NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"agency_id"?: string,"agent_id"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"language"?: string,"locality"?: string,"overview"?: NonNullable<Json>,"overview_approved_at"?: string | null,"slug"?: string | null,"status"?: string,"suggested_questions"?: NonNullable<Json>,"title"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_agency_id_fkey"
      columns: ["agency_id"]
isOneToOne: false
      referencedRelation: "agency"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "property_agent_id_agency_id_fkey"
      columns: ["agent_id","agency_id"]
isOneToOne: false
      referencedRelation: "agent"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                },"property_stat": {
                  Row: {
                    "agency_id": string,"day": string,"kind": string,"property_id": string,"total": number
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"day": string,"kind": string,"property_id": string,"total"?: number
                  }
                  Update: {
                    "agency_id"?: string,"day"?: string,"kind"?: string,"property_id"?: string,"total"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "property_stat_property_id_agency_id_fkey"
      columns: ["property_id","agency_id"]
isOneToOne: false
      referencedRelation: "property"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                },"question": {
                  Row: {
                    "agency_id": string,"answer": string | null,"answered_at": string | null,"answered_by": string | null,"created_at": string,"id": string,"last_asked_at": string,"property_id": string,"status": string,"text": string,"text_key": string,"times_asked": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"answer"?: string | null,"answered_at"?: string | null,"answered_by"?: string | null,"created_at"?: string,"id"?: string,"last_asked_at"?: string,"property_id": string,"status"?: string,"text": string,"text_key": string,"times_asked"?: number,"updated_at"?: string
                  }
                  Update: {
                    "agency_id"?: string,"answer"?: string | null,"answered_at"?: string | null,"answered_by"?: string | null,"created_at"?: string,"id"?: string,"last_asked_at"?: string,"property_id"?: string,"status"?: string,"text"?: string,"text_key"?: string,"times_asked"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "question_property_id_agency_id_fkey"
      columns: ["property_id","agency_id"]
isOneToOne: false
      referencedRelation: "property"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                },"room": {
                  Row: {
                    "agency_id": string,"ai_draft": Json | null,"approved_at": string | null,"created_at": string,"id": string,"name": NonNullable<Json>,"position": number,"property_id": string,"slug": string,"story": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agency_id": string,"ai_draft"?: Json | null,"approved_at"?: string | null,"created_at"?: string,"id"?: string,"name": NonNullable<Json>,"position"?: number,"property_id": string,"slug": string,"story"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "agency_id"?: string,"ai_draft"?: Json | null,"approved_at"?: string | null,"created_at"?: string,"id"?: string,"name"?: NonNullable<Json>,"position"?: number,"property_id"?: string,"slug"?: string,"story"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "room_property_id_agency_id_fkey"
      columns: ["property_id","agency_id"]
isOneToOne: false
      referencedRelation: "property"
      referencedColumns: ["id","agency_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "collega_agente":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"conta_statistica":
{ Args: { "p_kind": string,"p_property_id": string }; Returns: undefined
                           },
"lingua_immobile":
{ Args: { "immobile": string }; Returns: string
                           },
"mia_agenzia":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"registra_domanda":
{ Args: { "p_property_id": string,"p_text": string }; Returns: undefined
                           },
"sono_titolare":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"statistiche_immobile":
{ Args: { "p_from": string,"p_property_id": string }; Returns: {
              "first_day": string,"kind": string,"total": number
            }[]
                           },
"testo_valido":
{ Args: { "t": Json }; Returns: boolean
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
