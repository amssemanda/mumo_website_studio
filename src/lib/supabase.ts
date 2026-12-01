import { createClient } from '@supabase/supabase-js'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

type WebsiteSettingsRow = {
  id: string
  owner_id: string
  branch_id: string
  site_slug: string
  settings: Json
  updated_at: string
}

interface Database {
  public: {
    Tables: {
      website_settings: {
        Row: WebsiteSettingsRow
        Insert: Omit<WebsiteSettingsRow, 'id' | 'updated_at'> &
          Partial<Pick<WebsiteSettingsRow, 'id' | 'updated_at'>>
        Update: Partial<WebsiteSettingsRow>
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      ensure_demo_mumo_data: {
        Args: Record<never, never>
        Returns: undefined
      }
      ensure_demo_marketing_data: {
        Args: Record<never, never>
        Returns: undefined
      }
      get_website_editor_data: {
        Args: Record<never, never>
        Returns: Json
      }
      publish_website: {
        Args: { p_branch_id: string; p_publish_at?: string | null }
        Returns: Json
      }
      get_published_site: {
        Args: { p_site_slug: string }
        Returns: Json
      }
      get_website_publish_status: {
        Args: { p_branch_id: string }
        Returns: Json
      }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey)
  : null

export function toJson(value: unknown): Json {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return value
  }

  if (Array.isArray(value)) {
    return value.map(toJson)
  }

  if (typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, toJson(entry)]),
    )
  }

  throw new Error('Website settings contain a value that cannot be saved.')
}
