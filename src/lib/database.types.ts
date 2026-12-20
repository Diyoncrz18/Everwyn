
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
            "ai_settings": {
                  Row: {
                    "api_key": string | null,"base_url": string,"model": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "api_key"?: string | null,"base_url": string,"model": string,"user_id"?: string
                  }
                  Update: {
                    "api_key"?: string | null,"base_url"?: string,"model"?: string,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"assets": {
                  Row: {
                    "category": string,"created_at": string,"current_value": number | null,"id": string,"location": string | null,"name": string,"notes": string | null,"purchase_price": number | null,"purchased_on": string | null,"status": string,"updated_at": string,"user_id": string,"warranty_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"current_value"?: number | null,"id"?: string,"location"?: string | null,"name": string,"notes"?: string | null,"purchase_price"?: number | null,"purchased_on"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string,"warranty_until"?: string | null
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"current_value"?: number | null,"id"?: string,"location"?: string | null,"name"?: string,"notes"?: string | null,"purchase_price"?: number | null,"purchased_on"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string,"warranty_until"?: string | null
                  }
                  Relationships: [

                  ]
                },"bills": {
                  Row: {
                    "active": boolean,"amount": number,"category": string,"created_at": string,"due_day": number,"id": string,"name": string,"next_due_on": string,"notes": string | null,"repeat": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"amount": number,"category"?: string,"created_at"?: string,"due_day": number,"id"?: string,"name": string,"next_due_on": string,"notes"?: string | null,"repeat"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "active"?: boolean,"amount"?: number,"category"?: string,"created_at"?: string,"due_day"?: number,"id"?: string,"name"?: string,"next_due_on"?: string,"notes"?: string | null,"repeat"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"budgets": {
                  Row: {
                    "amount": number,"category": string,"created_at": string,"id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"category": string,"created_at"?: string,"id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"category"?: string,"created_at"?: string,"id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"clients": {
                  Row: {
                    "company": string | null,"created_at": string,"email": string | null,"id": string,"name": string,"notes": string | null,"phone": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name": string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "company"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [

                  ]
                },"debt_payments": {
                  Row: {
                    "amount": number,"created_at": string,"debt_id": string,"id": string,"note": string | null,"paid_on": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"debt_id": string,"id"?: string,"note"?: string | null,"paid_on": string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"debt_id"?: string,"id"?: string,"note"?: string | null,"paid_on"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "debt_payments_user_id_debt_id_fkey"
      columns: ["user_id","debt_id"]
isOneToOne: false
      referencedRelation: "debts"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"debts": {
                  Row: {
                    "amount": number,"created_at": string,"due_on": string | null,"id": string,"kind": string,"notes": string | null,"person": string,"started_on": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"due_on"?: string | null,"id"?: string,"kind": string,"notes"?: string | null,"person": string,"started_on"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"due_on"?: string | null,"id"?: string,"kind"?: string,"notes"?: string | null,"person"?: string,"started_on"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"invoices": {
                  Row: {
                    "client_id": string,"created_at": string,"discount": number,"due_on": string,"id": string,"issued_on": string,"items": NonNullable<Json>,"notes": string | null,"number": string,"paid_on": string | null,"project_id": string | null,"status": string,"subtotal": number | null,"tax_rate": number,"total": number | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"discount"?: number,"due_on": string,"id"?: string,"issued_on"?: string,"items": NonNullable<Json>,"notes"?: string | null,"number": string,"paid_on"?: string | null,"project_id"?: string | null,"status"?: string,"subtotal"?: never,"tax_rate"?: number,"total"?: never,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"discount"?: number,"due_on"?: string,"id"?: string,"issued_on"?: string,"items"?: NonNullable<Json>,"notes"?: string | null,"number"?: string,"paid_on"?: string | null,"project_id"?: string | null,"status"?: string,"subtotal"?: never,"tax_rate"?: number,"total"?: never,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_user_id_client_id_fkey"
      columns: ["user_id","client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["user_id","id"]
    },{
      foreignKeyName: "invoices_user_id_project_id_fkey"
      columns: ["user_id","project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"meeting_categories": {
                  Row: {
                    "color": string,"created_at": string,"id": string,"name": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color": string,"created_at"?: string,"id"?: string,"name": string,"user_id"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"id"?: string,"name"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"meetings": {
                  Row: {
                    "category_id": string | null,"created_at": string,"ends_at": string,"id": string,"location": string | null,"notes": string | null,"project_id": string | null,"starts_at": string,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"created_at"?: string,"ends_at": string,"id"?: string,"location"?: string | null,"notes"?: string | null,"project_id"?: string | null,"starts_at": string,"title": string,"user_id"?: string
                  }
                  Update: {
                    "category_id"?: string | null,"created_at"?: string,"ends_at"?: string,"id"?: string,"location"?: string | null,"notes"?: string | null,"project_id"?: string | null,"starts_at"?: string,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meetings_user_id_category_id_fkey"
      columns: ["user_id","category_id"]
isOneToOne: false
      referencedRelation: "meeting_categories"
      referencedColumns: ["user_id","id"]
    },{
      foreignKeyName: "meetings_user_id_project_id_fkey"
      columns: ["user_id","project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"note_boxes": {
                  Row: {
                    "color": string,"created_at": string,"icon": string,"id": string,"name": string,"pinned": boolean,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"icon"?: string,"id"?: string,"name": string,"pinned"?: boolean,"user_id"?: string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"icon"?: string,"id"?: string,"name"?: string,"pinned"?: boolean,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notes": {
                  Row: {
                    "archived": boolean,"box_id": string | null,"color": string,"content": string,"created_at": string,"id": string,"pinned": boolean,"tags": (string)[],"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived"?: boolean,"box_id"?: string | null,"color"?: string,"content"?: string,"created_at"?: string,"id"?: string,"pinned"?: boolean,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "archived"?: boolean,"box_id"?: string | null,"color"?: string,"content"?: string,"created_at"?: string,"id"?: string,"pinned"?: boolean,"tags"?: (string)[],"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notes_user_id_box_id_fkey"
      columns: ["user_id","box_id"]
isOneToOne: false
      referencedRelation: "note_boxes"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"projects": {
                  Row: {
                    "client_id": string | null,"created_at": string,"due_date": string | null,"github_repo": string | null,"id": string,"name": string,"start_date": string | null,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id"?: string | null,"created_at"?: string,"due_date"?: string | null,"github_repo"?: string | null,"id"?: string,"name": string,"start_date"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Update: {
                    "client_id"?: string | null,"created_at"?: string,"due_date"?: string | null,"github_repo"?: string | null,"id"?: string,"name"?: string,"start_date"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_user_id_client_id_fkey"
      columns: ["user_id","client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["user_id","id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "amount": number,"bill_id": string | null,"category": string | null,"created_at": string,"id": string,"invoice_id": string | null,"note": string | null,"occurred_on": string,"project_id": string | null,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"bill_id"?: string | null,"category"?: string | null,"created_at"?: string,"id"?: string,"invoice_id"?: string | null,"note"?: string | null,"occurred_on": string,"project_id"?: string | null,"type": string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"bill_id"?: string | null,"category"?: string | null,"created_at"?: string,"id"?: string,"invoice_id"?: string | null,"note"?: string | null,"occurred_on"?: string,"project_id"?: string | null,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_user_id_bill_id_fkey"
      columns: ["user_id","bill_id"]
isOneToOne: false
      referencedRelation: "bills"
      referencedColumns: ["user_id","id"]
    },{
      foreignKeyName: "transactions_user_id_invoice_id_fkey"
      columns: ["user_id","invoice_id"]
isOneToOne: false
      referencedRelation: "invoices"
      referencedColumns: ["user_id","id"]
    },{
      foreignKeyName: "transactions_user_id_project_id_fkey"
      columns: ["user_id","project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["user_id","id"]
    }
                  ]
                }
          }
          Views: {
            "daily_cashflow": {
                  Row: {
                    "expense": number | null,"income": number | null,"occurred_on": string,"transaction_count": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"project_totals": {
                  Row: {
                    "expense": number | null,"income": number | null,"project_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "add_debt_payment":
{ Args: { "expected_left": number,"note": string,"paid_amount": number,"paid_on": string,"target": string }; Returns: string
                           },
"delete_user":
{ Args: { "target": string }; Returns: undefined
                           },
"expense_by_category":
{ Args: { "from_date": string,"to_date": string }; Returns: {
              "category": string,"total": number
            }[]
                           },
"invoice_items_valid":
{ Args: { "items": Json }; Returns: boolean
                           },
"invoice_subtotal":
{ Args: { "items": Json }; Returns: number
                           },
"invoice_total":
{ Args: { "discount": number,"items": Json,"tax_rate": number }; Returns: number
                           },
"is_super_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"list_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"display_name": string,"email": string,"full_name": string,"id": string,"last_sign_in_at": string,"providers": (string)[],"status": string
            }[]
                           },
"pay_bill":
{ Args: { "paid_amount": number,"paid_on": string,"target": string }; Returns: string
                           },
"pay_invoice":
{ Args: { "paid_date": string,"target": string }; Returns: undefined
                           },
"set_user_blocked":
{ Args: { "blocked": boolean,"target": string }; Returns: undefined
                           },
"unpay_invoice":
{ Args: { "target": string }; Returns: undefined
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
