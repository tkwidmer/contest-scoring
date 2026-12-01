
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
            "categories": {
                  Row: {
                    "contest_id": string,"created_at": string,"deductions": NonNullable<Json>,"drop_rank": number | null,"guest_average": boolean,"id": string,"name": string,"round": string,"scored_by": string,"sort": number
                  }
                  Insert: {
                    "contest_id": string,"created_at"?: string,"deductions"?: NonNullable<Json>,"drop_rank"?: number | null,"guest_average"?: boolean,"id"?: string,"name": string,"round"?: string,"scored_by"?: string,"sort"?: number
                  }
                  Update: {
                    "contest_id"?: string,"created_at"?: string,"deductions"?: NonNullable<Json>,"drop_rank"?: number | null,"guest_average"?: boolean,"id"?: string,"name"?: string,"round"?: string,"scored_by"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    }
                  ]
                },"comments": {
                  Row: {
                    "approved": boolean,"body": string,"category_id": string | null,"contest_id": string,"contestant_id": string,"created_at": string,"edited_body": string | null,"id": string,"judge_id": string,"updated_at": string
                  }
                  Insert: {
                    "approved"?: boolean,"body": string,"category_id"?: string | null,"contest_id": string,"contestant_id": string,"created_at"?: string,"edited_body"?: string | null,"id"?: string,"judge_id": string,"updated_at"?: string
                  }
                  Update: {
                    "approved"?: boolean,"body"?: string,"category_id"?: string | null,"contest_id"?: string,"contestant_id"?: string,"created_at"?: string,"edited_body"?: string | null,"id"?: string,"judge_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "comments_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_contestant_id_fkey"
      columns: ["contestant_id"]
isOneToOne: false
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "comments_judge_id_fkey"
      columns: ["judge_id"]
isOneToOne: false
      referencedRelation: "judges"
      referencedColumns: ["id"]
    }
                  ]
                },"components": {
                  Row: {
                    "category_id": string,"created_at": string,"description": string | null,"id": string,"max_points": number,"min_points": number,"name": string,"sort": number,"step": number
                  }
                  Insert: {
                    "category_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"max_points": number,"min_points"?: number,"name": string,"sort"?: number,"step"?: number
                  }
                  Update: {
                    "category_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"max_points"?: number,"min_points"?: number,"name"?: string,"sort"?: number,"step"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "components_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"contestant_contacts": {
                  Row: {
                    "contestant_id": string,"email": string
                  }
                  Insert: {
                    "contestant_id": string,"email": string
                  }
                  Update: {
                    "contestant_id"?: string,"email"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contestant_contacts_contestant_id_fkey"
      columns: ["contestant_id"]
isOneToOne: true
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    }
                  ]
                },"contestants": {
                  Row: {
                    "contest_id": string,"created_at": string,"display_name": string,"finalist": boolean,"id": string,"number": number | null,"represents": string | null,"sort": number,"withdrawn": boolean
                  }
                  Insert: {
                    "contest_id": string,"created_at"?: string,"display_name": string,"finalist"?: boolean,"id"?: string,"number"?: number | null,"represents"?: string | null,"sort"?: number,"withdrawn"?: boolean
                  }
                  Update: {
                    "contest_id"?: string,"created_at"?: string,"display_name"?: string,"finalist"?: boolean,"id"?: string,"number"?: number | null,"represents"?: string | null,"sort"?: number,"withdrawn"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "contestants_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    }
                  ]
                },"contests": {
                  Row: {
                    "aggregation": string,"anonymize_comments": boolean,"created_at": string,"event_id": string,"final_result": Json | null,"finalist_count": number | null,"finalists_confirmed_at": string | null,"finalized_at": string | null,"id": string,"logo_path": string | null,"manual_winner_contestant_id": string | null,"manual_winner_reason": string | null,"name": string,"org_id": string,"prelim_aggregation": string,"prelim_carries": boolean,"report_as": string,"status": string,"threshold_pct": number | null,"threshold_single_only": boolean,"whole_points": boolean
                  }
                  Insert: {
                    "aggregation"?: string,"anonymize_comments"?: boolean,"created_at"?: string,"event_id": string,"final_result"?: Json | null,"finalist_count"?: number | null,"finalists_confirmed_at"?: string | null,"finalized_at"?: string | null,"id"?: string,"logo_path"?: string | null,"manual_winner_contestant_id"?: string | null,"manual_winner_reason"?: string | null,"name": string,"org_id": string,"prelim_aggregation"?: string,"prelim_carries"?: boolean,"report_as"?: string,"status"?: string,"threshold_pct"?: number | null,"threshold_single_only"?: boolean,"whole_points"?: boolean
                  }
                  Update: {
                    "aggregation"?: string,"anonymize_comments"?: boolean,"created_at"?: string,"event_id"?: string,"final_result"?: Json | null,"finalist_count"?: number | null,"finalists_confirmed_at"?: string | null,"finalized_at"?: string | null,"id"?: string,"logo_path"?: string | null,"manual_winner_contestant_id"?: string | null,"manual_winner_reason"?: string | null,"name"?: string,"org_id"?: string,"prelim_aggregation"?: string,"prelim_carries"?: boolean,"report_as"?: string,"status"?: string,"threshold_pct"?: number | null,"threshold_single_only"?: boolean,"whole_points"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "contests_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contests_manual_winner_contestant_id_fkey"
      columns: ["manual_winner_contestant_id"]
isOneToOne: false
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "contests_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "orgs"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "approval_requested_at": string | null,"approval_requested_by": string | null,"approved_at": string | null,"approved_by": string | null,"archived_at": string | null,"created_at": string,"id": string,"logo_path": string | null,"name": string,"org_id": string,"starts_on": string | null,"venue": string | null
                  }
                  Insert: {
                    "approval_requested_at"?: string | null,"approval_requested_by"?: string | null,"approved_at"?: string | null,"approved_by"?: string | null,"archived_at"?: string | null,"created_at"?: string,"id"?: string,"logo_path"?: string | null,"name": string,"org_id": string,"starts_on"?: string | null,"venue"?: string | null
                  }
                  Update: {
                    "approval_requested_at"?: string | null,"approval_requested_by"?: string | null,"approved_at"?: string | null,"approved_by"?: string | null,"archived_at"?: string | null,"created_at"?: string,"id"?: string,"logo_path"?: string | null,"name"?: string,"org_id"?: string,"starts_on"?: string | null,"venue"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_approval_requested_by_fkey"
      columns: ["approval_requested_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_approved_by_fkey"
      columns: ["approved_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "orgs"
      referencedColumns: ["id"]
    }
                  ]
                },"judges": {
                  Row: {
                    "contest_id": string,"created_at": string,"email": string | null,"guest": boolean,"id": string,"name": string,"sort": number,"user_id": string | null
                  }
                  Insert: {
                    "contest_id": string,"created_at"?: string,"email"?: string | null,"guest"?: boolean,"id"?: string,"name": string,"sort"?: number,"user_id"?: string | null
                  }
                  Update: {
                    "contest_id"?: string,"created_at"?: string,"email"?: string | null,"guest"?: boolean,"id"?: string,"name"?: string,"sort"?: number,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "judges_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "judges_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"org_invites": {
                  Row: {
                    "created_at": string,"email": string,"invited_by": string | null,"org_id": string,"role": string
                  }
                  Insert: {
                    "created_at"?: string,"email": string,"invited_by"?: string | null,"org_id": string,"role": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"invited_by"?: string | null,"org_id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_invites_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "org_invites_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "orgs"
      referencedColumns: ["id"]
    }
                  ]
                },"org_members": {
                  Row: {
                    "created_at": string,"org_id": string,"role": string,"user_id": string
                  }
                  Insert: {
                    "created_at"?: string,"org_id": string,"role": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"org_id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_members_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "orgs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "org_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"orgs": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"penalties": {
                  Row: {
                    "category_id": string,"contest_id": string,"contestant_id": string,"created_at": string,"created_by": string | null,"id": string,"tier": number
                  }
                  Insert: {
                    "category_id": string,"contest_id": string,"contestant_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"tier": number
                  }
                  Update: {
                    "category_id"?: string,"contest_id"?: string,"contestant_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"tier"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "penalties_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "penalties_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "penalties_contestant_id_fkey"
      columns: ["contestant_id"]
isOneToOne: false
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "penalties_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"id": string,"is_platform_admin": boolean
                  }
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"id": string,"is_platform_admin"?: boolean
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"id"?: string,"is_platform_admin"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"published_results": {
                  Row: {
                    "contest_id": string,"org_id": string,"published_at": string,"published_by": string | null,"show_breakdown": boolean,"snapshot": NonNullable<Json>
                  }
                  Insert: {
                    "contest_id": string,"org_id": string,"published_at"?: string,"published_by"?: string | null,"show_breakdown": boolean,"snapshot": NonNullable<Json>
                  }
                  Update: {
                    "contest_id"?: string,"org_id"?: string,"published_at"?: string,"published_by"?: string | null,"show_breakdown"?: boolean,"snapshot"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "published_results_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: true
      referencedRelation: "contests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "published_results_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "orgs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "published_results_published_by_fkey"
      columns: ["published_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"recusals": {
                  Row: {
                    "contestant_id": string,"judge_id": string,"reason": string | null
                  }
                  Insert: {
                    "contestant_id": string,"judge_id": string,"reason"?: string | null
                  }
                  Update: {
                    "contestant_id"?: string,"judge_id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recusals_contestant_id_fkey"
      columns: ["contestant_id"]
isOneToOne: false
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recusals_judge_id_fkey"
      columns: ["judge_id"]
isOneToOne: false
      referencedRelation: "judges"
      referencedColumns: ["id"]
    }
                  ]
                },"score_audit": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"component_id": string,"contest_id": string,"contestant_id": string,"id": number,"judge_id": string | null,"new_value": number | null,"old_value": number | null,"op": string,"score_id": string
                  }
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"component_id": string,"contest_id": string,"contestant_id": string,"id"?: never,"judge_id"?: string | null,"new_value"?: number | null,"old_value"?: number | null,"op": string,"score_id": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"component_id"?: string,"contest_id"?: string,"contestant_id"?: string,"id"?: never,"judge_id"?: string | null,"new_value"?: number | null,"old_value"?: number | null,"op"?: string,"score_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "score_audit_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    }
                  ]
                },"scores": {
                  Row: {
                    "component_id": string,"contest_id": string,"contestant_id": string,"entered_by": string | null,"id": string,"judge_id": string | null,"updated_at": string,"value": number
                  }
                  Insert: {
                    "component_id": string,"contest_id": string,"contestant_id": string,"entered_by"?: string | null,"id"?: string,"judge_id"?: string | null,"updated_at"?: string,"value": number
                  }
                  Update: {
                    "component_id"?: string,"contest_id"?: string,"contestant_id"?: string,"entered_by"?: string | null,"id"?: string,"judge_id"?: string | null,"updated_at"?: string,"value"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "scores_component_id_fkey"
      columns: ["component_id"]
isOneToOne: false
      referencedRelation: "components"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scores_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scores_contestant_id_fkey"
      columns: ["contestant_id"]
isOneToOne: false
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scores_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "scores_judge_id_fkey"
      columns: ["judge_id"]
isOneToOne: false
      referencedRelation: "judges"
      referencedColumns: ["id"]
    }
                  ]
                },"sheet_audit": {
                  Row: {
                    "action": string,"category_id": string,"changed_at": string,"changed_by": string | null,"contest_id": string,"contestant_id": string,"id": number,"judge_id": string,"reason": string | null
                  }
                  Insert: {
                    "action": string,"category_id": string,"changed_at"?: string,"changed_by"?: string | null,"contest_id": string,"contestant_id": string,"id"?: never,"judge_id": string,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"category_id"?: string,"changed_at"?: string,"changed_by"?: string | null,"contest_id"?: string,"contestant_id"?: string,"id"?: never,"judge_id"?: string,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sheet_audit_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    }
                  ]
                },"sheet_submissions": {
                  Row: {
                    "category_id": string,"contest_id": string,"contestant_id": string,"judge_id": string,"submitted_at": string,"submitted_by": string | null,"unlock_reason": string | null,"unlocked_at": string | null,"unlocked_by": string | null
                  }
                  Insert: {
                    "category_id": string,"contest_id": string,"contestant_id": string,"judge_id": string,"submitted_at"?: string,"submitted_by"?: string | null,"unlock_reason"?: string | null,"unlocked_at"?: string | null,"unlocked_by"?: string | null
                  }
                  Update: {
                    "category_id"?: string,"contest_id"?: string,"contestant_id"?: string,"judge_id"?: string,"submitted_at"?: string,"submitted_by"?: string | null,"unlock_reason"?: string | null,"unlocked_at"?: string | null,"unlocked_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sheet_submissions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sheet_submissions_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sheet_submissions_contestant_id_fkey"
      columns: ["contestant_id"]
isOneToOne: false
      referencedRelation: "contestants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sheet_submissions_judge_id_fkey"
      columns: ["judge_id"]
isOneToOne: false
      referencedRelation: "judges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sheet_submissions_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sheet_submissions_unlocked_by_fkey"
      columns: ["unlocked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"templates": {
                  Row: {
                    "created_at": string,"created_by": string | null,"description": string | null,"id": string,"name": string,"org_id": string | null,"rubric": NonNullable<Json>,"visibility": string
                  }
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"name": string,"org_id"?: string | null,"rubric": NonNullable<Json>,"visibility"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"description"?: string | null,"id"?: string,"name"?: string,"org_id"?: string | null,"rubric"?: NonNullable<Json>,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "templates_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "templates_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "orgs"
      referencedColumns: ["id"]
    }
                  ]
                },"tiebreak_steps": {
                  Row: {
                    "all_judges": boolean,"category_ids": (string)[],"contest_id": string,"step_no": number
                  }
                  Insert: {
                    "all_judges"?: boolean,"category_ids": (string)[],"contest_id": string,"step_no": number
                  }
                  Update: {
                    "all_judges"?: boolean,"category_ids"?: (string)[],"contest_id"?: string,"step_no"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "tiebreak_steps_contest_id_fkey"
      columns: ["contest_id"]
isOneToOne: false
      referencedRelation: "contests"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "claim_invites":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"clone_contest":
{ Args: { "p_event": string,"p_name": string,"p_source": string }; Returns: string
                           },
"confirm_finalists":
{ Args: { "p_contest": string,"p_finalists": (string)[] }; Returns: undefined
                           },
"contest_final_result":
{ Args: { "p_contest": string }; Returns: Json
                           },
"create_contest_from_template":
{ Args: { "p_event": string,"p_name": string,"p_template": string }; Returns: string
                           },
"create_org":
{ Args: { "p_name": string }; Returns: string
                           },
"event_approvals":
{ Args: Record<PropertyKey, never>; Returns: {
              "approved_at": string,"contests": number,"event_id": string,"event_name": string,"org_name": string,"owner_email": string,"requested_at": string,"starts_on": string
            }[]
                           },
"finalize_contest":
{ Args: { "p_contest": string,"p_result": Json }; Returns: undefined
                           },
"publish_contest":
{ Args: { "p_contest": string,"p_show_breakdown": boolean }; Returns: undefined
                           },
"request_event_approval":
{ Args: { "p_event": string }; Returns: undefined
                           },
"review_comment":
{ Args: { "p_approved": boolean,"p_comment": string,"p_edited_body": string }; Returns: undefined
                           },
"save_contest_as_template":
{ Args: { "p_contest": string,"p_description": string,"p_name": string,"p_visibility": string }; Returns: string
                           },
"set_contest_status":
{ Args: { "p_contest": string,"p_status": string }; Returns: undefined
                           },
"set_event_approval":
{ Args: { "p_approved": boolean,"p_event": string }; Returns: undefined
                           },
"set_event_date":
{ Args: { "p_date": string,"p_event": string }; Returns: undefined
                           },
"submit_sheet":
{ Args: { "p_category": string,"p_contestant": string,"p_judge": string }; Returns: undefined
                           },
"unlock_sheet":
{ Args: { "p_category": string,"p_contestant": string,"p_judge": string,"p_reason": string }; Returns: undefined
                           },
"unpublish_contest":
{ Args: { "p_contest": string }; Returns: undefined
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

