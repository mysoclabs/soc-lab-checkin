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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      assessment_assignments: {
        Row: {
          assessment_id: string
          created_at: string
          email: string
          id: string
          student_id: string
        }
        Insert: {
          assessment_id: string
          created_at?: string
          email: string
          id?: string
          student_id: string
        }
        Update: {
          assessment_id?: string
          created_at?: string
          email?: string
          id?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_assignments_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_assignments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_attempts: {
        Row: {
          answers: Json
          assessment_id: string
          correct_count: number | null
          current_index: number
          email: string
          id: string
          manual_marks: Json
          marked: Json
          max_score: number | null
          option_order: Json
          passed: boolean | null
          pending_review_count: number | null
          percentage: number | null
          question_order: Json
          question_times: Json
          score: number | null
          skipped_count: number | null
          started_at: string
          status: string
          submitted_at: string | null
          time_taken_seconds: number | null
          updated_at: string
          user_id: string
          wrong_count: number | null
        }
        Insert: {
          answers?: Json
          assessment_id: string
          correct_count?: number | null
          current_index?: number
          email: string
          id?: string
          manual_marks?: Json
          marked?: Json
          max_score?: number | null
          option_order?: Json
          passed?: boolean | null
          pending_review_count?: number | null
          percentage?: number | null
          question_order?: Json
          question_times?: Json
          score?: number | null
          skipped_count?: number | null
          started_at?: string
          status?: string
          submitted_at?: string | null
          time_taken_seconds?: number | null
          updated_at?: string
          user_id: string
          wrong_count?: number | null
        }
        Update: {
          answers?: Json
          assessment_id?: string
          correct_count?: number | null
          current_index?: number
          email?: string
          id?: string
          manual_marks?: Json
          marked?: Json
          max_score?: number | null
          option_order?: Json
          passed?: boolean | null
          pending_review_count?: number | null
          percentage?: number | null
          question_order?: Json
          question_times?: Json
          score?: number | null
          skipped_count?: number | null
          started_at?: string
          status?: string
          submitted_at?: string | null
          time_taken_seconds?: number | null
          updated_at?: string
          user_id?: string
          wrong_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assessment_attempts_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_events: {
        Row: {
          assessment_id: string
          attempt_id: string
          created_at: string
          duration_seconds: number | null
          id: string
          question_index: number | null
          type: string
          user_id: string
        }
        Insert: {
          assessment_id: string
          attempt_id: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          question_index?: number | null
          type: string
          user_id: string
        }
        Update: {
          assessment_id?: string
          attempt_id?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          question_index?: number | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_events_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_events_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "assessment_attempts"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_questions: {
        Row: {
          assessment_id: string
          correct: Json
          created_at: string
          id: string
          image_url: string | null
          marks: number
          options: Json
          position: number
          prompt: string
          required: boolean
          type: string
          updated_at: string
        }
        Insert: {
          assessment_id: string
          correct?: Json
          created_at?: string
          id?: string
          image_url?: string | null
          marks?: number
          options?: Json
          position?: number
          prompt?: string
          required?: boolean
          type?: string
          updated_at?: string
        }
        Update: {
          assessment_id?: string
          correct?: Json
          created_at?: string
          id?: string
          image_url?: string | null
          marks?: number
          options?: Json
          position?: number
          prompt?: string
          required?: boolean
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_questions_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
        ]
      }
      assessments: {
        Row: {
          available_from: string | null
          created_at: string
          created_by: string | null
          department: string | null
          description: string | null
          due_at: string | null
          duration_minutes: number
          id: string
          instructions: string | null
          passing_percentage: number
          published_at: string | null
          settings: Json
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          available_from?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          description?: string | null
          due_at?: string | null
          duration_minutes?: number
          id?: string
          instructions?: string | null
          passing_percentage?: number
          published_at?: string | null
          settings?: Json
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          available_from?: string | null
          created_at?: string
          created_by?: string | null
          department?: string | null
          description?: string | null
          due_at?: string | null
          duration_minutes?: number
          id?: string
          instructions?: string | null
          passing_percentage?: number
          published_at?: string | null
          settings?: Json
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          check_in: string | null
          check_out: string | null
          created_at: string
          date: string
          id: string
          status: string
          student_id: string
        }
        Insert: {
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          id?: string
          status?: string
          student_id: string
        }
        Update: {
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity: string
          entity_id: string | null
          id: string
          ip_address: string | null
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity: string
          entity_id?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity?: string
          entity_id?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      employee_shifts: {
        Row: {
          created_at: string
          effective_from: string
          employee_id: string
          id: string
          shift_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          effective_from?: string
          employee_id: string
          id?: string
          shift_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          effective_from?: string
          employee_id?: string
          id?: string
          shift_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_shifts_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employee_shifts_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string
          created_by: string | null
          expense_date: string
          id: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          category: string
          created_at?: string
          created_by?: string | null
          expense_date?: string
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          created_by?: string | null
          expense_date?: string
          id?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      holidays: {
        Row: {
          created_at: string
          date: string
          description: string | null
          id: string
          name: string
          type: Database["public"]["Enums"]["holiday_type"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          date: string
          description?: string | null
          id?: string
          name: string
          type?: Database["public"]["Enums"]["holiday_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          description?: string | null
          id?: string
          name?: string
          type?: Database["public"]["Enums"]["holiday_type"]
          updated_at?: string
        }
        Relationships: []
      }
      invoices: {
        Row: {
          amount: number
          client_name: string
          created_at: string
          due_date: string
          id: string
          invoice_number: string
          issue_date: string
          notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          client_name: string
          created_at?: string
          due_date: string
          id?: string
          invoice_number: string
          issue_date?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          client_name?: string
          created_at?: string
          due_date?: string
          id?: string
          invoice_number?: string
          issue_date?: string
          notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      leave_requests: {
        Row: {
          admin_comment: string | null
          created_at: string
          employee_id: string
          end_date: string
          id: string
          leave_type: Database["public"]["Enums"]["leave_type"]
          reason: string
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string
          status: Database["public"]["Enums"]["leave_status"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_comment?: string | null
          created_at?: string
          employee_id: string
          end_date: string
          id?: string
          leave_type: Database["public"]["Enums"]["leave_type"]
          reason: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_comment?: string | null
          created_at?: string
          employee_id?: string
          end_date?: string
          id?: string
          leave_type?: Database["public"]["Enums"]["leave_type"]
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["leave_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          ip_address: string | null
          success: boolean
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip_address?: string | null
          success: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          success?: boolean
        }
        Relationships: []
      }
      notifications: {
        Row: {
          audience: string
          created_at: string
          id: string
          link: string | null
          message: string | null
          read: boolean
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          audience?: string
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean
          title: string
          type: string
          user_id?: string | null
        }
        Update: {
          audience?: string
          created_at?: string
          id?: string
          link?: string | null
          message?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      office_settings: {
        Row: {
          created_at: string
          grace_period_minutes: number
          half_day_threshold: string
          id: number
          late_threshold: string
          office_end_time: string
          office_start_time: string
          updated_at: string
          working_hours: number
        }
        Insert: {
          created_at?: string
          grace_period_minutes?: number
          half_day_threshold?: string
          id?: number
          late_threshold?: string
          office_end_time?: string
          office_start_time?: string
          updated_at?: string
          working_hours?: number
        }
        Update: {
          created_at?: string
          grace_period_minutes?: number
          half_day_threshold?: string
          id?: number
          late_threshold?: string
          office_end_time?: string
          office_start_time?: string
          updated_at?: string
          working_hours?: number
        }
        Relationships: []
      }
      password_reset_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          ip_address: string | null
          success: boolean
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip_address?: string | null
          success: boolean
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          success?: boolean
        }
        Relationships: []
      }
      payroll: {
        Row: {
          amount: number
          created_at: string
          employee_id: string | null
          employee_name: string
          employee_type: string
          id: string
          notes: string | null
          paid_at: string | null
          period_month: number
          period_year: number
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          employee_id?: string | null
          employee_name: string
          employee_type?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_month: number
          period_year: number
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          employee_id?: string | null
          employee_name?: string
          employee_type?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          period_month?: number
          period_year?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_checkins: {
        Row: {
          completed_at: string | null
          created_at: string
          created_by: string
          hr_feedback: string | null
          id: string
          pip_id: string
          progress_percent: number
          rating: number | null
          scheduled_date: string
          shared_summary: string | null
          updated_at: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          created_by: string
          hr_feedback?: string | null
          id?: string
          pip_id: string
          progress_percent?: number
          rating?: number | null
          scheduled_date: string
          shared_summary?: string | null
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          created_by?: string
          hr_feedback?: string | null
          id?: string
          pip_id?: string
          progress_percent?: number
          rating?: number | null
          scheduled_date?: string
          shared_summary?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_checkins_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: false
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_comments: {
        Row: {
          author_email: string
          author_role: string
          author_user_id: string
          body: string
          created_at: string
          id: string
          pip_id: string
        }
        Insert: {
          author_email: string
          author_role: string
          author_user_id: string
          body: string
          created_at?: string
          id?: string
          pip_id: string
        }
        Update: {
          author_email?: string
          author_role?: string
          author_user_id?: string
          body?: string
          created_at?: string
          id?: string
          pip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_comments_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: false
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_documents: {
        Row: {
          content_type: string | null
          created_at: string
          file_name: string
          id: string
          pip_id: string
          shared_with_employee: boolean
          size_bytes: number
          storage_path: string
          uploaded_by: string
          uploaded_by_email: string
        }
        Insert: {
          content_type?: string | null
          created_at?: string
          file_name: string
          id?: string
          pip_id: string
          shared_with_employee?: boolean
          size_bytes?: number
          storage_path: string
          uploaded_by: string
          uploaded_by_email: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          file_name?: string
          id?: string
          pip_id?: string
          shared_with_employee?: boolean
          size_bytes?: number
          storage_path?: string
          uploaded_by?: string
          uploaded_by_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_documents_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: false
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_employee_responses: {
        Row: {
          acknowledged_at: string | null
          created_at: string
          created_by: string
          id: string
          pip_id: string
          response: string | null
          updated_at: string
        }
        Insert: {
          acknowledged_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          pip_id: string
          response?: string | null
          updated_at?: string
        }
        Update: {
          acknowledged_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          pip_id?: string
          response?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_employee_responses_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: true
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_goals: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          id: string
          kpi: string
          pip_id: string
          position: number
          progress_percent: number
          rating: number | null
          shared_feedback: string | null
          status: string
          supporting_evidence: string | null
          target: string
          title: string
          updated_at: string
          weight: number
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          id?: string
          kpi: string
          pip_id: string
          position?: number
          progress_percent?: number
          rating?: number | null
          shared_feedback?: string | null
          status?: string
          supporting_evidence?: string | null
          target: string
          title: string
          updated_at?: string
          weight?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          id?: string
          kpi?: string
          pip_id?: string
          position?: number
          progress_percent?: number
          rating?: number | null
          shared_feedback?: string | null
          status?: string
          supporting_evidence?: string | null
          target?: string
          title?: string
          updated_at?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "pip_goals_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: false
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_internal_notes: {
        Row: {
          author_email: string
          checkin_id: string | null
          created_at: string
          created_by: string
          id: string
          note: string
          pip_id: string
        }
        Insert: {
          author_email: string
          checkin_id?: string | null
          created_at?: string
          created_by: string
          id?: string
          note: string
          pip_id: string
        }
        Update: {
          author_email?: string
          checkin_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          note?: string
          pip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_internal_notes_checkin_id_fkey"
            columns: ["checkin_id"]
            isOneToOne: false
            referencedRelation: "pip_checkins"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pip_internal_notes_pip_id_fkey"
            columns: ["pip_id"]
            isOneToOne: false
            referencedRelation: "pip_records"
            referencedColumns: ["id"]
          },
        ]
      }
      pip_records: {
        Row: {
          close_reason: string | null
          closed_at: string | null
          consequences: string | null
          created_at: string
          created_by: string
          department: string | null
          designation: string | null
          duration_days: number
          employee_email: string
          employee_id: string | null
          employee_name: string
          end_date: string
          extension_reason: string | null
          manager_email: string | null
          manager_user_id: string | null
          focus_areas: string[]
          hr_owner_email: string
          hr_owner_user_id: string
          id: string
          performance_concerns: string
          progress_percent: number
          published_at: string | null
          review_frequency_days: number
          start_date: string
          status: string
          support_provided: string | null
          updated_at: string
        }
        Insert: {
          close_reason?: string | null
          closed_at?: string | null
          consequences?: string | null
          created_at?: string
          created_by: string
          department?: string | null
          designation?: string | null
          duration_days: number
          employee_email: string
          employee_id?: string | null
          employee_name: string
          end_date: string
          extension_reason?: string | null
          manager_email?: string | null
          manager_user_id?: string | null
          focus_areas?: string[]
          hr_owner_email: string
          hr_owner_user_id: string
          id?: string
          performance_concerns: string
          progress_percent?: number
          published_at?: string | null
          review_frequency_days?: number
          start_date: string
          status?: string
          support_provided?: string | null
          updated_at?: string
        }
        Update: {
          close_reason?: string | null
          closed_at?: string | null
          consequences?: string | null
          created_at?: string
          created_by?: string
          department?: string | null
          designation?: string | null
          duration_days?: number
          employee_email?: string
          employee_id?: string | null
          employee_name?: string
          end_date?: string
          extension_reason?: string | null
          manager_email?: string | null
          manager_user_id?: string | null
          focus_areas?: string[]
          hr_owner_email?: string
          hr_owner_user_id?: string
          id?: string
          performance_concerns?: string
          progress_percent?: number
          published_at?: string | null
          review_frequency_days?: number
          start_date?: string
          status?: string
          support_provided?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pip_records_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      revenues: {
        Row: {
          amount: number
          client_name: string | null
          created_at: string
          description: string | null
          id: string
          revenue_date: string
          source: string
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          client_name?: string | null
          created_at?: string
          description?: string | null
          id?: string
          revenue_date?: string
          source: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          client_name?: string | null
          created_at?: string
          description?: string | null
          id?: string
          revenue_date?: string
          source?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      shifts: {
        Row: {
          created_at: string
          end_time: string
          id: string
          is_default: boolean
          late_cutoff_minutes: number
          name: string
          start_time: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_time: string
          id?: string
          is_default?: boolean
          late_cutoff_minutes?: number
          name: string
          start_time: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_time?: string
          id?: string
          is_default?: boolean
          late_cutoff_minutes?: number
          name?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          batch: string | null
          created_at: string
          department: string | null
          designation: string | null
          email: string
          id: string
          joining_date: string | null
          name: string
          phone: string | null
          photo_url: string | null
          qr_code: string | null
          student_id: string
        }
        Insert: {
          batch?: string | null
          created_at?: string
          department?: string | null
          designation?: string | null
          email: string
          id?: string
          joining_date?: string | null
          name: string
          phone?: string | null
          photo_url?: string | null
          qr_code?: string | null
          student_id?: string
        }
        Update: {
          batch?: string | null
          created_at?: string
          department?: string | null
          designation?: string | null
          email?: string
          id?: string
          joining_date?: string | null
          name?: string
          phone?: string | null
          photo_url?: string | null
          qr_code?: string | null
          student_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      work_updates: {
        Row: {
          branch_name: string | null
          branch_pushed: boolean
          created_at: string
          employee_code: string | null
          employee_email: string
          employee_id: string | null
          employee_name: string
          employee_user_id: string
          id: string
          website: string
          work_date: string
          work_description: string
        }
        Insert: {
          branch_name?: string | null
          branch_pushed?: boolean
          created_at?: string
          employee_code?: string | null
          employee_email: string
          employee_id?: string | null
          employee_name: string
          employee_user_id: string
          id?: string
          website: string
          work_date?: string
          work_description: string
        }
        Update: {
          branch_name?: string | null
          branch_pushed?: boolean
          created_at?: string
          employee_code?: string | null
          employee_email?: string
          employee_id?: string | null
          employee_name?: string
          employee_user_id?: string
          id?: string
          website?: string
          work_date?: string
          work_description?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_updates_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_email: { Args: never; Returns: string }
      generate_student_id: { Args: never; Returns: string }
      has_finance_access: { Args: { _user_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "super_admin" | "hr_admin" | "employee" | "founder" | "finance"
      holiday_type: "public" | "company"
      leave_status: "pending" | "approved" | "rejected"
      leave_type: "casual" | "sick" | "emergency" | "wfh"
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
    Enums: {
      app_role: ["super_admin", "hr_admin", "employee", "founder", "finance"],
      holiday_type: ["public", "company"],
      leave_status: ["pending", "approved", "rejected"],
      leave_type: ["casual", "sick", "emergency", "wfh"],
    },
  },
} as const
