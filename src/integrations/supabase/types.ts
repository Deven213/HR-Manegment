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
      assets: {
        Row: {
          asset_id: string
          assigned_to: string | null
          condition: string
          created_at: string
          id: string
          name: string
          purchase_date: string | null
          serial_number: string | null
          status: string
          type: string
          updated_at: string
        }
        Insert: {
          asset_id: string
          assigned_to?: string | null
          condition?: string
          created_at?: string
          id?: string
          name: string
          purchase_date?: string | null
          serial_number?: string | null
          status?: string
          type: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          assigned_to?: string | null
          condition?: string
          created_at?: string
          id?: string
          name?: string
          purchase_date?: string | null
          serial_number?: string | null
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          check_in_time: string
          check_out_time: string | null
          created_at: string
          date: string
          employee_id: string
          id: string
          leave_deducted: boolean
          status: string
          total_working_hours: number | null
          updated_at: string
        }
        Insert: {
          check_in_time?: string
          check_out_time?: string | null
          created_at?: string
          date?: string
          employee_id: string
          id?: string
          leave_deducted?: boolean
          status?: string
          total_working_hours?: number | null
          updated_at?: string
        }
        Update: {
          check_in_time?: string
          check_out_time?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          id?: string
          leave_deducted?: boolean
          status?: string
          total_working_hours?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      business_rules: {
        Row: {
          actions: Json
          condition_logic: string
          conditions: Json
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          schedule: string | null
          updated_at: string
        }
        Insert: {
          actions?: Json
          condition_logic?: string
          conditions?: Json
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          schedule?: string | null
          updated_at?: string
        }
        Update: {
          actions?: Json
          condition_logic?: string
          conditions?: Json
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          schedule?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      candidates: {
        Row: {
          candidate_role: string | null
          created_at: string
          current_company: string | null
          email: string
          experience_years: number | null
          id: string
          name: string
          notes: string | null
          phone: string | null
          resume_path: string | null
          skills: string[] | null
          source: string | null
          updated_at: string
        }
        Insert: {
          candidate_role?: string | null
          created_at?: string
          current_company?: string | null
          email: string
          experience_years?: number | null
          id?: string
          name: string
          notes?: string | null
          phone?: string | null
          resume_path?: string | null
          skills?: string[] | null
          source?: string | null
          updated_at?: string
        }
        Update: {
          candidate_role?: string | null
          created_at?: string
          current_company?: string | null
          email?: string
          experience_years?: number | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string | null
          resume_path?: string | null
          skills?: string[] | null
          source?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      company_events: {
        Row: {
          created_at: string
          created_by: string
          department_ids: string[] | null
          description: string | null
          event_date: string
          event_time: string | null
          event_type: string
          id: string
          is_welcome_event: boolean
          participants_type: string
          status: string
          title: string
          updated_at: string
          welcome_employee_id: string | null
        }
        Insert: {
          created_at?: string
          created_by: string
          department_ids?: string[] | null
          description?: string | null
          event_date: string
          event_time?: string | null
          event_type?: string
          id?: string
          is_welcome_event?: boolean
          participants_type?: string
          status?: string
          title: string
          updated_at?: string
          welcome_employee_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          department_ids?: string[] | null
          description?: string | null
          event_date?: string
          event_time?: string | null
          event_type?: string
          id?: string
          is_welcome_event?: boolean
          participants_type?: string
          status?: string
          title?: string
          updated_at?: string
          welcome_employee_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "company_events_welcome_employee_id_fkey"
            columns: ["welcome_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      course_assignments: {
        Row: {
          assigned_by: string
          completed_at: string | null
          course_id: string
          created_at: string
          due_date: string | null
          employee_id: string
          id: string
          status: string
          updated_at: string
        }
        Insert: {
          assigned_by: string
          completed_at?: string | null
          course_id: string
          created_at?: string
          due_date?: string | null
          employee_id: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_by?: string
          completed_at?: string | null
          course_id?: string
          created_at?: string
          due_date?: string | null
          employee_id?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      course_certificates: {
        Row: {
          certificate_number: string
          course_id: string
          employee_id: string
          id: string
          issued_at: string
        }
        Insert: {
          certificate_number: string
          course_id: string
          employee_id: string
          id?: string
          issued_at?: string
        }
        Update: {
          certificate_number?: string
          course_id?: string
          employee_id?: string
          id?: string
          issued_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_certificates_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_certificates_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          content_text: string | null
          content_type: string
          content_url: string | null
          created_at: string
          duration_minutes: number
          id: string
          module_id: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          content_text?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          module_id: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          content_text?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          module_id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          sort_order: number
          title: string
          updated_at: string
        }
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          created_at: string
          created_by: string
          department_id: string | null
          description: string | null
          difficulty_level: string
          duration_hours: number
          id: string
          instructor: string | null
          is_mandatory: boolean
          is_published: boolean
          skill_category: string
          thumbnail_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          department_id?: string | null
          description?: string | null
          difficulty_level?: string
          duration_hours?: number
          id?: string
          instructor?: string | null
          is_mandatory?: boolean
          is_published?: boolean
          skill_category?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          department_id?: string | null
          description?: string | null
          difficulty_level?: string
          duration_hours?: number
          id?: string
          instructor?: string | null
          is_mandatory?: boolean
          is_published?: boolean
          skill_category?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      document_requests: {
        Row: {
          created_at: string
          employee_id: string
          generated_at: string | null
          generated_by: string | null
          generated_file_path: string | null
          id: string
          reason: string | null
          rejected_reason: string | null
          status: string
          template_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          employee_id: string
          generated_at?: string | null
          generated_by?: string | null
          generated_file_path?: string | null
          id?: string
          reason?: string | null
          rejected_reason?: string | null
          status?: string
          template_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          generated_at?: string | null
          generated_by?: string | null
          generated_file_path?: string | null
          id?: string
          reason?: string | null
          rejected_reason?: string | null
          status?: string
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "document_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      document_templates: {
        Row: {
          content_template: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          type: string
          updated_at: string
        }
        Insert: {
          content_template: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          type: string
          updated_at?: string
        }
        Update: {
          content_template?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          created_at: string
          employee_id: string
          file_path: string | null
          file_size: string | null
          id: string
          name: string
          original_document_id: string | null
          status: string
          type: string
          uploaded_by: string | null
          version: number
        }
        Insert: {
          created_at?: string
          employee_id: string
          file_path?: string | null
          file_size?: string | null
          id?: string
          name: string
          original_document_id?: string | null
          status?: string
          type: string
          uploaded_by?: string | null
          version?: number
        }
        Update: {
          created_at?: string
          employee_id?: string
          file_path?: string | null
          file_size?: string | null
          id?: string
          name?: string
          original_document_id?: string | null
          status?: string
          type?: string
          uploaded_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_original_document_id_fkey"
            columns: ["original_document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_bank_details: {
        Row: {
          account_holder_name: string
          account_number: string
          bank_name: string
          created_at: string
          employee_id: string
          id: string
          ifsc_code: string
          is_verified: boolean
          updated_at: string
        }
        Insert: {
          account_holder_name: string
          account_number: string
          bank_name: string
          created_at?: string
          employee_id: string
          id?: string
          ifsc_code: string
          is_verified?: boolean
          updated_at?: string
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          bank_name?: string
          created_at?: string
          employee_id?: string
          id?: string
          ifsc_code?: string
          is_verified?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_bank_details_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: true
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_goals: {
        Row: {
          category: string
          created_at: string
          current_value: number
          description: string | null
          due_date: string | null
          employee_id: string
          id: string
          status: string
          target_value: number
          title: string
          updated_at: string
          weight: number
          year: number
        }
        Insert: {
          category?: string
          created_at?: string
          current_value?: number
          description?: string | null
          due_date?: string | null
          employee_id: string
          id?: string
          status?: string
          target_value?: number
          title: string
          updated_at?: string
          weight?: number
          year?: number
        }
        Update: {
          category?: string
          created_at?: string
          current_value?: number
          description?: string | null
          due_date?: string | null
          employee_id?: string
          id?: string
          status?: string
          target_value?: number
          title?: string
          updated_at?: string
          weight?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "employee_goals_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_skills: {
        Row: {
          acquired_at: string
          acquired_from_course_id: string | null
          employee_id: string
          id: string
          proficiency_level: string
          skill_name: string
        }
        Insert: {
          acquired_at?: string
          acquired_from_course_id?: string | null
          employee_id: string
          id?: string
          proficiency_level?: string
          skill_name: string
        }
        Update: {
          acquired_at?: string
          acquired_from_course_id?: string | null
          employee_id?: string
          id?: string
          proficiency_level?: string
          skill_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_skills_acquired_from_course_id_fkey"
            columns: ["acquired_from_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_skills_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          address: string | null
          allowance_pct: number
          allowed_leaves_per_month: number
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          department_id: string | null
          email: string
          employee_id: string
          employment_type: string
          id: string
          joining_date: string
          leave_balance: number
          manager_id: string | null
          name: string
          phone: string | null
          role: string
          salary: number
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          allowance_pct?: number
          allowed_leaves_per_month?: number
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          department_id?: string | null
          email: string
          employee_id: string
          employment_type?: string
          id?: string
          joining_date?: string
          leave_balance?: number
          manager_id?: string | null
          name: string
          phone?: string | null
          role?: string
          salary?: number
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          allowance_pct?: number
          allowed_leaves_per_month?: number
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          department_id?: string | null
          email?: string
          employee_id?: string
          employment_type?: string
          id?: string
          joining_date?: string
          leave_balance?: number
          manager_id?: string | null
          name?: string
          phone?: string | null
          role?: string
          salary?: number
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      event_greetings: {
        Row: {
          author_name: string | null
          created_at: string
          event_id: string
          id: string
          message: string
          user_id: string
        }
        Insert: {
          author_name?: string | null
          created_at?: string
          event_id: string
          id?: string
          message: string
          user_id: string
        }
        Update: {
          author_name?: string | null
          created_at?: string
          event_id?: string
          id?: string
          message?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_greetings_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "company_events"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_claims: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          employee_id: string
          expense_date: string
          expense_type: string
          finance_approved_at: string | null
          finance_approved_by: string | null
          finance_comment: string | null
          hr_approved_at: string | null
          hr_approved_by: string | null
          hr_comment: string | null
          id: string
          manager_approved_at: string | null
          manager_approved_by: string | null
          manager_comment: string | null
          reimbursed_in_payroll_id: string | null
          rejected_at: string | null
          rejected_by: string | null
          rejection_reason: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          description?: string | null
          employee_id: string
          expense_date?: string
          expense_type?: string
          finance_approved_at?: string | null
          finance_approved_by?: string | null
          finance_comment?: string | null
          hr_approved_at?: string | null
          hr_approved_by?: string | null
          hr_comment?: string | null
          id?: string
          manager_approved_at?: string | null
          manager_approved_by?: string | null
          manager_comment?: string | null
          reimbursed_in_payroll_id?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          employee_id?: string
          expense_date?: string
          expense_type?: string
          finance_approved_at?: string | null
          finance_approved_by?: string | null
          finance_comment?: string | null
          hr_approved_at?: string | null
          hr_approved_by?: string | null
          hr_comment?: string | null
          id?: string
          manager_approved_at?: string | null
          manager_approved_by?: string | null
          manager_comment?: string | null
          reimbursed_in_payroll_id?: string | null
          rejected_at?: string | null
          rejected_by?: string | null
          rejection_reason?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_claims_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_claims_reimbursed_in_payroll_id_fkey"
            columns: ["reimbursed_in_payroll_id"]
            isOneToOne: false
            referencedRelation: "payroll_records"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_receipts: {
        Row: {
          expense_claim_id: string
          file_name: string
          file_path: string
          file_size: string | null
          file_type: string | null
          id: string
          uploaded_at: string
        }
        Insert: {
          expense_claim_id: string
          file_name: string
          file_path: string
          file_size?: string | null
          file_type?: string | null
          id?: string
          uploaded_at?: string
        }
        Update: {
          expense_claim_id?: string
          file_name?: string
          file_path?: string
          file_size?: string | null
          file_type?: string | null
          id?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_receipts_expense_claim_id_fkey"
            columns: ["expense_claim_id"]
            isOneToOne: false
            referencedRelation: "expense_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      helpdesk_tickets: {
        Row: {
          assigned_to: string | null
          category: string
          created_at: string
          description: string | null
          employee_id: string
          id: string
          priority: string
          resolved_at: string | null
          sla_due_at: string | null
          status: string
          subject: string
          ticket_id: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          category: string
          created_at?: string
          description?: string | null
          employee_id: string
          id?: string
          priority?: string
          resolved_at?: string | null
          sla_due_at?: string | null
          status?: string
          subject: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          created_at?: string
          description?: string | null
          employee_id?: string
          id?: string
          priority?: string
          resolved_at?: string | null
          sla_due_at?: string | null
          status?: string
          subject?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "helpdesk_tickets_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "helpdesk_tickets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          applicable_department_id: string | null
          applicable_location: string | null
          created_at: string
          created_by: string
          date: string
          description: string | null
          holiday_type: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          year: number
        }
        Insert: {
          applicable_department_id?: string | null
          applicable_location?: string | null
          created_at?: string
          created_by: string
          date: string
          description?: string | null
          holiday_type?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          year?: number
        }
        Update: {
          applicable_department_id?: string | null
          applicable_location?: string | null
          created_at?: string
          created_by?: string
          date?: string
          description?: string | null
          holiday_type?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "holidays_applicable_department_id_fkey"
            columns: ["applicable_department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          difficulty: string | null
          expected_answer: string | null
          generated_by_ai: boolean
          id: string
          job_opening_id: string
          question: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          expected_answer?: string | null
          generated_by_ai?: boolean
          id?: string
          job_opening_id: string
          question: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          expected_answer?: string | null
          generated_by_ai?: boolean
          id?: string
          job_opening_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_questions_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
        ]
      }
      interviews: {
        Row: {
          created_at: string
          duration_minutes: number
          feedback: string | null
          id: string
          interview_type: string
          interviewer_id: string | null
          job_application_id: string
          location: string | null
          rating: number | null
          recommendation: string | null
          scheduled_at: string
          status: string
          strengths: string | null
          updated_at: string
          weaknesses: string | null
        }
        Insert: {
          created_at?: string
          duration_minutes?: number
          feedback?: string | null
          id?: string
          interview_type?: string
          interviewer_id?: string | null
          job_application_id: string
          location?: string | null
          rating?: number | null
          recommendation?: string | null
          scheduled_at: string
          status?: string
          strengths?: string | null
          updated_at?: string
          weaknesses?: string | null
        }
        Update: {
          created_at?: string
          duration_minutes?: number
          feedback?: string | null
          id?: string
          interview_type?: string
          interviewer_id?: string | null
          job_application_id?: string
          location?: string | null
          rating?: number | null
          recommendation?: string | null
          scheduled_at?: string
          status?: string
          strengths?: string | null
          updated_at?: string
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interviews_interviewer_id_fkey"
            columns: ["interviewer_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interviews_job_application_id_fkey"
            columns: ["job_application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      job_applications: {
        Row: {
          applied_at: string
          candidate_id: string
          hire_date: string | null
          id: string
          job_opening_id: string
          match_score: number | null
          offer_date: string | null
          rejection_reason: string | null
          status: string
          updated_at: string
        }
        Insert: {
          applied_at?: string
          candidate_id: string
          hire_date?: string | null
          id?: string
          job_opening_id: string
          match_score?: number | null
          offer_date?: string | null
          rejection_reason?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          applied_at?: string
          candidate_id?: string
          hire_date?: string | null
          id?: string
          job_opening_id?: string
          match_score?: number | null
          offer_date?: string | null
          rejection_reason?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_applications_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_applications_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
        ]
      }
      job_openings: {
        Row: {
          created_at: string
          created_by: string
          department_id: string | null
          description: string | null
          employment_type: string | null
          experience_max: number | null
          experience_min: number | null
          filled_positions: number
          id: string
          location: string | null
          positions: number
          requirements: string | null
          skills: string[] | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          department_id?: string | null
          description?: string | null
          employment_type?: string | null
          experience_max?: number | null
          experience_min?: number | null
          filled_positions?: number
          id?: string
          location?: string | null
          positions?: number
          requirements?: string | null
          skills?: string[] | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          department_id?: string | null
          description?: string | null
          employment_type?: string | null
          experience_max?: number | null
          experience_min?: number | null
          filled_positions?: number
          id?: string
          location?: string | null
          positions?: number
          requirements?: string | null
          skills?: string[] | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_openings_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_approval_steps: {
        Row: {
          acted_at: string | null
          approver_id: string | null
          approver_role: string
          comment: string | null
          created_at: string
          id: string
          leave_request_id: string
          status: string
          step_order: number
        }
        Insert: {
          acted_at?: string | null
          approver_id?: string | null
          approver_role: string
          comment?: string | null
          created_at?: string
          id?: string
          leave_request_id: string
          status?: string
          step_order: number
        }
        Update: {
          acted_at?: string | null
          approver_id?: string | null
          approver_role?: string
          comment?: string | null
          created_at?: string
          id?: string
          leave_request_id?: string
          status?: string
          step_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_approval_steps_leave_request_id_fkey"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_audit_log: {
        Row: {
          action: string
          actor_id: string
          actor_name: string | null
          actor_role: string | null
          comment: string | null
          created_at: string
          id: string
          leave_request_id: string
        }
        Insert: {
          action: string
          actor_id: string
          actor_name?: string | null
          actor_role?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          leave_request_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          actor_name?: string | null
          actor_role?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          leave_request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_audit_log_leave_request_id_fkey"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          applied_date: string
          approved_by: string | null
          created_at: string
          current_approver_role: string | null
          employee_id: string
          end_date: string
          id: string
          reason: string | null
          start_date: string
          status: string
          total_days: number
          type: string
          updated_at: string
          workflow_stage: string
        }
        Insert: {
          applied_date?: string
          approved_by?: string | null
          created_at?: string
          current_approver_role?: string | null
          employee_id: string
          end_date: string
          id?: string
          reason?: string | null
          start_date: string
          status?: string
          total_days?: number
          type: string
          updated_at?: string
          workflow_stage?: string
        }
        Update: {
          applied_date?: string
          approved_by?: string | null
          created_at?: string
          current_approver_role?: string | null
          employee_id?: string
          end_date?: string
          id?: string
          reason?: string | null
          start_date?: string
          status?: string
          total_days?: number
          type?: string
          updated_at?: string
          workflow_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_progress: {
        Row: {
          completed_at: string | null
          created_at: string
          employee_id: string
          id: string
          lesson_id: string
          started_at: string | null
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          employee_id: string
          id?: string
          lesson_id: string
          started_at?: string | null
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          employee_id?: string
          id?: string
          lesson_id?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payroll_audit_logs: {
        Row: {
          action: string
          actor_id: string
          actor_name: string | null
          actor_role: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
        }
        Insert: {
          action: string
          actor_id: string
          actor_name?: string | null
          actor_role?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string
          actor_name?: string | null
          actor_role?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      payroll_otp: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          otp_code: string
          purpose: string
          used: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          otp_code: string
          purpose?: string
          used?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          otp_code?: string
          purpose?: string
          used?: boolean
          user_id?: string
        }
        Relationships: []
      }
      payroll_records: {
        Row: {
          allowances: number
          basic_salary: number
          bonus: number
          created_at: string
          deductions: number
          employee_id: string
          id: string
          leave_deductions: number
          month: string
          net_salary: number
          payment_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          allowances?: number
          basic_salary?: number
          bonus?: number
          created_at?: string
          deductions?: number
          employee_id: string
          id?: string
          leave_deductions?: number
          month: string
          net_salary?: number
          payment_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          allowances?: number
          basic_salary?: number
          bonus?: number
          created_at?: string
          deductions?: number
          employee_id?: string
          id?: string
          leave_deductions?: number
          month?: string
          net_salary?: number
          payment_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_transactions: {
        Row: {
          account_number_masked: string | null
          amount: number
          bank_name: string | null
          created_at: string
          employee_id: string
          failure_reason: string | null
          id: string
          initiated_by: string
          otp_verified: boolean
          payroll_record_id: string
          status: string
          transaction_ref: string | null
          updated_at: string
        }
        Insert: {
          account_number_masked?: string | null
          amount?: number
          bank_name?: string | null
          created_at?: string
          employee_id: string
          failure_reason?: string | null
          id?: string
          initiated_by: string
          otp_verified?: boolean
          payroll_record_id: string
          status?: string
          transaction_ref?: string | null
          updated_at?: string
        }
        Update: {
          account_number_masked?: string | null
          amount?: number
          bank_name?: string | null
          created_at?: string
          employee_id?: string
          failure_reason?: string | null
          id?: string
          initiated_by?: string
          otp_verified?: boolean
          payroll_record_id?: string
          status?: string
          transaction_ref?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_transactions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_transactions_payroll_record_id_fkey"
            columns: ["payroll_record_id"]
            isOneToOne: false
            referencedRelation: "payroll_records"
            referencedColumns: ["id"]
          },
        ]
      }
      peer_feedback: {
        Row: {
          areas_for_improvement: string | null
          comments: string | null
          created_at: string
          id: string
          is_anonymous: boolean
          overall_rating: number | null
          relationship: string
          review_id: string
          reviewer_employee_id: string | null
          strengths: string | null
        }
        Insert: {
          areas_for_improvement?: string | null
          comments?: string | null
          created_at?: string
          id?: string
          is_anonymous?: boolean
          overall_rating?: number | null
          relationship?: string
          review_id: string
          reviewer_employee_id?: string | null
          strengths?: string | null
        }
        Update: {
          areas_for_improvement?: string | null
          comments?: string | null
          created_at?: string
          id?: string
          is_anonymous?: boolean
          overall_rating?: number | null
          relationship?: string
          review_id?: string
          reviewer_employee_id?: string | null
          strengths?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "peer_feedback_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "performance_reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "peer_feedback_reviewer_employee_id_fkey"
            columns: ["reviewer_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_reviews: {
        Row: {
          created_at: string
          cycle_id: string
          employee_id: string
          hr_comments: string | null
          hr_finalized_at: string | null
          id: string
          is_locked: boolean
          manager_recommendation: string | null
          manager_review_submitted_at: string | null
          overall_score: number
          reviewer_id: string | null
          reviewer_user_id: string | null
          self_review_submitted_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          cycle_id: string
          employee_id: string
          hr_comments?: string | null
          hr_finalized_at?: string | null
          id?: string
          is_locked?: boolean
          manager_recommendation?: string | null
          manager_review_submitted_at?: string | null
          overall_score?: number
          reviewer_id?: string | null
          reviewer_user_id?: string | null
          self_review_submitted_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cycle_id?: string
          employee_id?: string
          hr_comments?: string | null
          hr_finalized_at?: string | null
          id?: string
          is_locked?: boolean
          manager_recommendation?: string | null
          manager_review_submitted_at?: string | null
          overall_score?: number
          reviewer_id?: string | null
          reviewer_user_id?: string | null
          self_review_submitted_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_reviews_cycle_id_fkey"
            columns: ["cycle_id"]
            isOneToOne: false
            referencedRelation: "review_cycles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_summaries: {
        Row: {
          attendance_rate: number
          comments: string | null
          created_at: string
          employee_id: string
          goal_completion_rate: number
          id: string
          overall_score: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          task_completion_rate: number
          updated_at: string
          year: number
        }
        Insert: {
          attendance_rate?: number
          comments?: string | null
          created_at?: string
          employee_id: string
          goal_completion_rate?: number
          id?: string
          overall_score?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          task_completion_rate?: number
          updated_at?: string
          year: number
        }
        Update: {
          attendance_rate?: number
          comments?: string | null
          created_at?: string
          employee_id?: string
          goal_completion_rate?: number
          id?: string
          overall_score?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          task_completion_rate?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "performance_summaries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          created_at: string
          date_of_birth: string | null
          email: string
          id: string
          name: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email: string
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          client: string | null
          created_at: string
          end_date: string | null
          id: string
          name: string
          progress: number
          project_id: string
          start_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          client?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          name: string
          progress?: number
          project_id: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          client?: string | null
          created_at?: string
          end_date?: string | null
          id?: string
          name?: string
          progress?: number
          project_id?: string
          start_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      referral_rewards: {
        Row: {
          amount: number
          approved_at: string | null
          approved_by: string | null
          created_at: string
          id: string
          notes: string | null
          paid_at: string | null
          paid_in_payroll_id: string | null
          referral_id: string
          referrer_employee_id: string
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          paid_in_payroll_id?: string | null
          referral_id: string
          referrer_employee_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          paid_in_payroll_id?: string | null
          referral_id?: string
          referrer_employee_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_rewards_paid_in_payroll_id_fkey"
            columns: ["paid_in_payroll_id"]
            isOneToOne: false
            referencedRelation: "payroll_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_rewards_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_rewards_referrer_employee_id_fkey"
            columns: ["referrer_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      referrals: {
        Row: {
          candidate_email: string
          candidate_experience_years: number | null
          candidate_id: string | null
          candidate_name: string
          candidate_phone: string | null
          candidate_skills: string[] | null
          created_at: string
          id: string
          job_application_id: string | null
          job_opening_id: string
          notes: string | null
          referrer_employee_id: string
          resume_path: string | null
          status: string
          updated_at: string
        }
        Insert: {
          candidate_email: string
          candidate_experience_years?: number | null
          candidate_id?: string | null
          candidate_name: string
          candidate_phone?: string | null
          candidate_skills?: string[] | null
          created_at?: string
          id?: string
          job_application_id?: string | null
          job_opening_id: string
          notes?: string | null
          referrer_employee_id: string
          resume_path?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          candidate_email?: string
          candidate_experience_years?: number | null
          candidate_id?: string | null
          candidate_name?: string
          candidate_phone?: string | null
          candidate_skills?: string[] | null
          created_at?: string
          id?: string
          job_application_id?: string | null
          job_opening_id?: string
          notes?: string | null
          referrer_employee_id?: string
          resume_path?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "candidates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_job_application_id_fkey"
            columns: ["job_application_id"]
            isOneToOne: false
            referencedRelation: "job_applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_job_opening_id_fkey"
            columns: ["job_opening_id"]
            isOneToOne: false
            referencedRelation: "job_openings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrals_referrer_employee_id_fkey"
            columns: ["referrer_employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      review_criteria_ratings: {
        Row: {
          created_at: string
          criteria: string
          id: string
          manager_comment: string | null
          manager_rating: number | null
          review_id: string
          self_comment: string | null
          self_rating: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          criteria: string
          id?: string
          manager_comment?: string | null
          manager_rating?: number | null
          review_id: string
          self_comment?: string | null
          self_rating?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          criteria?: string
          id?: string
          manager_comment?: string | null
          manager_rating?: number | null
          review_id?: string
          self_comment?: string | null
          self_rating?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_criteria_ratings_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "performance_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_cycles: {
        Row: {
          created_at: string
          created_by: string
          end_date: string
          id: string
          manager_weight: number
          peer_weight: number
          period_type: string
          self_weight: number
          start_date: string
          status: string
          template_id: string | null
          title: string
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          created_by: string
          end_date: string
          id?: string
          manager_weight?: number
          peer_weight?: number
          period_type?: string
          self_weight?: number
          start_date: string
          status?: string
          template_id?: string | null
          title: string
          updated_at?: string
          year?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          end_date?: string
          id?: string
          manager_weight?: number
          peer_weight?: number
          period_type?: string
          self_weight?: number
          start_date?: string
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "review_cycles_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "review_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      review_template_criteria: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          label: string
          sort_order: number
          template_id: string
          weight: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          label: string
          sort_order?: number
          template_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          label?: string
          sort_order?: number
          template_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "review_template_criteria_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "review_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      review_templates: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_default: boolean
          manager_weight: number
          name: string
          peer_weight: number
          self_weight: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          is_default?: boolean
          manager_weight?: number
          name: string
          peer_weight?: number
          self_weight?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_default?: boolean
          manager_weight?: number
          name?: string
          peer_weight?: number
          self_weight?: number
          updated_at?: string
        }
        Relationships: []
      }
      rule_execution_logs: {
        Row: {
          affected_employees: number
          details: Json | null
          error_message: string | null
          executed_at: string
          executed_by: string | null
          id: string
          rule_id: string
          rule_name: string
          status: string
          trigger_type: string
        }
        Insert: {
          affected_employees?: number
          details?: Json | null
          error_message?: string | null
          executed_at?: string
          executed_by?: string | null
          id?: string
          rule_id: string
          rule_name: string
          status?: string
          trigger_type?: string
        }
        Update: {
          affected_employees?: number
          details?: Json | null
          error_message?: string | null
          executed_at?: string
          executed_by?: string | null
          id?: string
          rule_id?: string
          rule_name?: string
          status?: string
          trigger_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_execution_logs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "business_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_revisions: {
        Row: {
          created_at: string
          effective_date: string
          employee_id: string
          id: string
          new_allowance_pct: number
          new_salary: number
          previous_allowance_pct: number
          previous_salary: number
          reason: string | null
          revised_by: string
        }
        Insert: {
          created_at?: string
          effective_date?: string
          employee_id: string
          id?: string
          new_allowance_pct?: number
          new_salary?: number
          previous_allowance_pct?: number
          previous_salary?: number
          reason?: string | null
          revised_by: string
        }
        Update: {
          created_at?: string
          effective_date?: string
          employee_id?: string
          id?: string
          new_allowance_pct?: number
          new_salary?: number
          previous_allowance_pct?: number
          previous_salary?: number
          reason?: string | null
          revised_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "salary_revisions_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      self_assessments: {
        Row: {
          achievements: string | null
          challenges_faced: string | null
          created_at: string
          id: string
          projects_worked_on: string | null
          review_id: string
          skills_learned: string | null
          suggestions: string | null
          updated_at: string
        }
        Insert: {
          achievements?: string | null
          challenges_faced?: string | null
          created_at?: string
          id?: string
          projects_worked_on?: string | null
          review_id: string
          skills_learned?: string | null
          suggestions?: string | null
          updated_at?: string
        }
        Update: {
          achievements?: string | null
          challenges_faced?: string | null
          created_at?: string
          id?: string
          projects_worked_on?: string | null
          review_id?: string
          skills_learned?: string | null
          suggestions?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "self_assessments_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "performance_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          project_id: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          project_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          project_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_comments: {
        Row: {
          author_id: string
          author_name: string | null
          author_role: string | null
          content: string
          created_at: string
          id: string
          is_internal: boolean
          ticket_id: string
        }
        Insert: {
          author_id: string
          author_name?: string | null
          author_role?: string | null
          content: string
          created_at?: string
          id?: string
          is_internal?: boolean
          ticket_id: string
        }
        Update: {
          author_id?: string
          author_name?: string | null
          author_role?: string | null
          content?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_comments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "helpdesk_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheet_entries: {
        Row: {
          comments: string | null
          created_at: string
          date: string
          employee_id: string
          hours_worked: number
          id: string
          project_id: string | null
          task_description: string
          timesheet_id: string
          updated_at: string
          work_type: string
        }
        Insert: {
          comments?: string | null
          created_at?: string
          date: string
          employee_id: string
          hours_worked?: number
          id?: string
          project_id?: string | null
          task_description: string
          timesheet_id: string
          updated_at?: string
          work_type?: string
        }
        Update: {
          comments?: string | null
          created_at?: string
          date?: string
          employee_id?: string
          hours_worked?: number
          id?: string
          project_id?: string | null
          task_description?: string
          timesheet_id?: string
          updated_at?: string
          work_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheet_entries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timesheet_entries_timesheet_id_fkey"
            columns: ["timesheet_id"]
            isOneToOne: false
            referencedRelation: "timesheets"
            referencedColumns: ["id"]
          },
        ]
      }
      timesheets: {
        Row: {
          created_at: string
          employee_id: string
          id: string
          month: string
          review_comment: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string | null
          total_hours: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          employee_id: string
          id?: string
          month: string
          review_comment?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          total_hours?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          employee_id?: string
          id?: string
          month?: string
          review_comment?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string | null
          total_hours?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "timesheets_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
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
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_employee_id_for_user: { Args: { _user_id: string }; Returns: string }
      get_managed_employee_ids: {
        Args: { _user_id: string }
        Returns: string[]
      }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "super_admin" | "hr" | "manager" | "employee" | "director"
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
      app_role: ["super_admin", "hr", "manager", "employee", "director"],
    },
  },
} as const
