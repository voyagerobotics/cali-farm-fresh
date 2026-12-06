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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          display_order: number
          icon: string
          id: string
          is_hidden: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          icon?: string
          id?: string
          is_hidden?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          icon?: string
          id?: string
          is_hidden?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          created_at: string
          delivery_charge: number
          eta_minutes: number | null
          free_delivery_threshold: number | null
          id: string
          is_active: boolean
          max_distance_km: number
          min_distance_km: number
          min_order_value: number
          zone_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_charge: number
          eta_minutes?: number | null
          free_delivery_threshold?: number | null
          id?: string
          is_active?: boolean
          max_distance_km: number
          min_distance_km?: number
          min_order_value?: number
          zone_name: string
        }
        Update: {
          created_at?: string
          delivery_charge?: number
          eta_minutes?: number | null
          free_delivery_threshold?: number | null
          id?: string
          is_active?: boolean
          max_distance_km?: number
          min_distance_km?: number
          min_order_value?: number
          zone_name?: string
        }
        Relationships: []
      }
      email_logs: {
        Row: {
          created_at: string
          email_type: string
          error_message: string | null
          id: string
          metadata: Json | null
          recipient_email: string
          recipient_name: string | null
          related_order_id: string | null
          related_preorder_id: string | null
          resend_id: string | null
          status: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_type: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          recipient_email: string
          recipient_name?: string | null
          related_order_id?: string | null
          related_preorder_id?: string | null
          resend_id?: string | null
          status?: string
          subject: string
        }
        Update: {
          created_at?: string
          email_type?: string
          error_message?: string | null
          id?: string
          metadata?: Json | null
          recipient_email?: string
          recipient_name?: string | null
          related_order_id?: string | null
          related_preorder_id?: string | null
          resend_id?: string | null
          status?: string
          subject?: string
        }
        Relationships: []
      }
      error_logs: {
        Row: {
          additional_context: Json | null
          created_at: string
          error_message: string
          error_stack: string | null
          error_type: string | null
          id: string
          page_path: string | null
          session_id: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          additional_context?: Json | null
          created_at?: string
          error_message: string
          error_stack?: string | null
          error_type?: string | null
          id?: string
          page_path?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          additional_context?: Json | null
          created_at?: string
          error_message?: string
          error_stack?: string | null
          error_type?: string | null
          id?: string
          page_path?: string | null
          session_id?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      farm_visit_bookings: {
        Row: {
          admin_notes: string | null
          contact_person: string
          created_at: string
          email: string | null
          estimated_charge: number
          grade_level: string
          id: string
          notes: string | null
          per_student_charge: number
          phone: string
          preferred_date: string
          school_name: string
          status: string
          student_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          contact_person: string
          created_at?: string
          email?: string | null
          estimated_charge?: number
          grade_level: string
          id?: string
          notes?: string | null
          per_student_charge?: number
          phone: string
          preferred_date: string
          school_name: string
          status?: string
          student_count: number
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          contact_person?: string
          created_at?: string
          email?: string | null
          estimated_charge?: number
          grade_level?: string
          id?: string
          notes?: string | null
          per_student_charge?: number
          phone?: string
          preferred_date?: string
          school_name?: string
          status?: string
          student_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      farmer_enquiries: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          interest: string | null
          location: string | null
          message: string | null
          phone: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          interest?: string | null
          location?: string | null
          message?: string | null
          phone: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          interest?: string | null
          location?: string | null
          message?: string | null
          phone?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      nav_links: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_visible: boolean
          label: string
          link_type: string
          link_value: string
          open_in_new_tab: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_visible?: boolean
          label: string
          link_type?: string
          link_value: string
          open_in_new_tab?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_visible?: boolean
          label?: string
          link_type?: string
          link_value?: string
          open_in_new_tab?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      offline_customers: {
        Row: {
          address: string | null
          created_at: string
          created_by: string | null
          email: string | null
          full_name: string
          id: string
          notes: string | null
          phone: string
          pincode: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name: string
          id?: string
          notes?: string | null
          phone: string
          pincode?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string
          pincode?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit?: string | null
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_otp_verifications: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          failed_attempts: number
          id: string
          otp_code: string
          user_id: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          failed_attempts?: number
          id?: string
          otp_code: string
          user_id: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          failed_attempts?: number
          id?: string
          otp_code?: string
          user_id?: string
          verified?: boolean
        }
        Relationships: []
      }
      orders: {
        Row: {
          created_at: string
          delivery_address: string
          delivery_charge: number | null
          delivery_latitude: number | null
          delivery_longitude: number | null
          delivery_name: string
          delivery_phone: string
          delivery_slot: string | null
          id: string
          notes: string | null
          order_date: string
          order_number: string
          order_source: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_screenshot_url: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          payment_verified_at: string | null
          status: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at: string
          upi_reference: string | null
          user_id: string | null
          whatsapp_opt_out: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_address: string
          delivery_charge?: number | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_name: string
          delivery_phone: string
          delivery_slot?: string | null
          id?: string
          notes?: string | null
          order_date: string
          order_number: string
          order_source?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_screenshot_url?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          payment_verified_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal: number
          total: number
          updated_at?: string
          upi_reference?: string | null
          user_id?: string | null
          whatsapp_opt_out?: boolean
        }
        Update: {
          created_at?: string
          delivery_address?: string
          delivery_charge?: number | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_name?: string
          delivery_phone?: string
          delivery_slot?: string | null
          id?: string
          notes?: string | null
          order_date?: string
          order_number?: string
          order_source?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_screenshot_url?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          payment_verified_at?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          subtotal?: number
          total?: number
          updated_at?: string
          upi_reference?: string | null
          user_id?: string | null
          whatsapp_opt_out?: boolean
        }
        Relationships: []
      }
      page_visits: {
        Row: {
          created_at: string
          id: string
          ip_address: string | null
          page_path: string
          referrer: string | null
          session_id: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip_address?: string | null
          page_path: string
          referrer?: string | null
          session_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          ip_address?: string | null
          page_path?: string
          referrer?: string | null
          session_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      password_reset_otps: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          failed_attempts: number
          id: string
          otp_code: string
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          failed_attempts?: number
          id?: string
          otp_code: string
          verified?: boolean
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          failed_attempts?: number
          id?: string
          otp_code?: string
          verified?: boolean
        }
        Relationships: []
      }
      pre_order_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          pre_order_id: string | null
          product_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          pre_order_id?: string | null
          product_name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          pre_order_id?: string | null
          product_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pre_order_notifications_pre_order_id_fkey"
            columns: ["pre_order_id"]
            isOneToOne: false
            referencedRelation: "pre_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      pre_orders: {
        Row: {
          banner_id: string | null
          created_at: string
          customer_email: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_charge: number | null
          delivery_distance_km: number | null
          delivery_pincode: string | null
          id: string
          notes: string | null
          payment_amount: number | null
          payment_status: string
          product_name: string
          quantity: number
          razorpay_payment_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banner_id?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_charge?: number | null
          delivery_distance_km?: number | null
          delivery_pincode?: string | null
          id?: string
          notes?: string | null
          payment_amount?: number | null
          payment_status?: string
          product_name: string
          quantity?: number
          razorpay_payment_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          banner_id?: string | null
          created_at?: string
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_charge?: number | null
          delivery_distance_km?: number | null
          delivery_pincode?: string | null
          id?: string
          notes?: string | null
          payment_amount?: number | null
          payment_status?: string
          product_name?: string
          quantity?: number
          razorpay_payment_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pre_orders_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "promotional_banners"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          created_at: string
          display_order: number | null
          id: string
          is_available: boolean | null
          name: string
          price: number
          product_id: string
          stock_quantity: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          id?: string
          is_available?: boolean | null
          name: string
          price: number
          product_id: string
          stock_quantity?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          id?: string
          is_available?: boolean | null
          name?: string
          price?: number
          product_id?: string
          stock_quantity?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_views: {
        Row: {
          created_at: string
          id: string
          product_id: string
          session_id: string
          user_id: string | null
          view_duration_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          session_id: string
          user_id?: string | null
          view_duration_seconds?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          session_id?: string
          user_id?: string | null
          view_duration_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_views_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          discount_enabled: boolean | null
          discount_type: string | null
          discount_value: number | null
          id: string
          image_url: string | null
          image_urls: string[] | null
          is_available: boolean | null
          is_bestseller: boolean | null
          is_fresh_today: boolean | null
          is_hidden: boolean | null
          name: string
          price: number
          stock_quantity: number | null
          subcategory: string | null
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          discount_enabled?: boolean | null
          discount_type?: string | null
          discount_value?: number | null
          id?: string
          image_url?: string | null
          image_urls?: string[] | null
          is_available?: boolean | null
          is_bestseller?: boolean | null
          is_fresh_today?: boolean | null
          is_hidden?: boolean | null
          name: string
          price: number
          stock_quantity?: number | null
          subcategory?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          discount_enabled?: boolean | null
          discount_type?: string | null
          discount_value?: number | null
          id?: string
          image_url?: string | null
          image_urls?: string[] | null
          is_available?: boolean | null
          is_bestseller?: boolean | null
          is_fresh_today?: boolean | null
          is_hidden?: boolean | null
          name?: string
          price?: number
          stock_quantity?: number | null
          subcategory?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          pincode: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          pincode?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          pincode?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      promotional_banners: {
        Row: {
          background_color: string | null
          badge_text: string | null
          created_at: string
          cta_link: string | null
          cta_text: string | null
          description: string | null
          display_order: number
          end_date: string | null
          hide_quantity: boolean
          id: string
          image_url: string | null
          is_active: boolean
          payment_required: boolean
          price_per_unit: number | null
          product_name: string
          start_date: string | null
          subtitle: string | null
          text_color: string | null
          title: string
          unit: string | null
          updated_at: string
          weight_options: Json | null
        }
        ComputedFields: never
        Insert: {
          background_color?: string | null
          badge_text?: string | null
          created_at?: string
          cta_link?: string | null
          cta_text?: string | null
          description?: string | null
          display_order?: number
          end_date?: string | null
          hide_quantity?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          payment_required?: boolean
          price_per_unit?: number | null
          product_name: string
          start_date?: string | null
          subtitle?: string | null
          text_color?: string | null
          title?: string
          unit?: string | null
          updated_at?: string
          weight_options?: Json | null
        }
        Update: {
          background_color?: string | null
          badge_text?: string | null
          created_at?: string
          cta_link?: string | null
          cta_text?: string | null
          description?: string | null
          display_order?: number
          end_date?: string | null
          hide_quantity?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          payment_required?: boolean
          price_per_unit?: number | null
          product_name?: string
          start_date?: string | null
          subtitle?: string | null
          text_color?: string | null
          title?: string
          unit?: string | null
          updated_at?: string
          weight_options?: Json | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string
          delivery_rate_per_km: number | null
          delivery_time_slot: string
          farm_visit_days: string
          farm_visit_enabled: boolean
          farm_visit_hours: string
          farm_visit_max_college: number
          farm_visit_max_primary: number
          farm_visit_max_secondary: number
          farm_visit_notes: string | null
          farm_visit_period: string
          farm_visit_price_college: number
          farm_visit_price_school: number
          free_delivery_threshold: number | null
          id: string
          map_url: string | null
          order_days: string[]
          seasonal_box_badge: string
          seasonal_box_button_link: string | null
          seasonal_box_button_text: string
          seasonal_box_description: string
          seasonal_box_price: number
          seasonal_box_title: string
          show_seasonal_box: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivery_rate_per_km?: number | null
          delivery_time_slot?: string
          farm_visit_days?: string
          farm_visit_enabled?: boolean
          farm_visit_hours?: string
          farm_visit_max_college?: number
          farm_visit_max_primary?: number
          farm_visit_max_secondary?: number
          farm_visit_notes?: string | null
          farm_visit_period?: string
          farm_visit_price_college?: number
          farm_visit_price_school?: number
          free_delivery_threshold?: number | null
          id?: string
          map_url?: string | null
          order_days?: string[]
          seasonal_box_badge?: string
          seasonal_box_button_link?: string | null
          seasonal_box_button_text?: string
          seasonal_box_description?: string
          seasonal_box_price?: number
          seasonal_box_title?: string
          show_seasonal_box?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          delivery_rate_per_km?: number | null
          delivery_time_slot?: string
          farm_visit_days?: string
          farm_visit_enabled?: boolean
          farm_visit_hours?: string
          farm_visit_max_college?: number
          farm_visit_max_primary?: number
          farm_visit_max_secondary?: number
          farm_visit_notes?: string | null
          farm_visit_period?: string
          farm_visit_price_college?: number
          farm_visit_price_school?: number
          free_delivery_threshold?: number | null
          id?: string
          map_url?: string | null
          order_days?: string[]
          seasonal_box_badge?: string
          seasonal_box_button_link?: string | null
          seasonal_box_button_text?: string
          seasonal_box_description?: string
          seasonal_box_price?: number
          seasonal_box_title?: string
          show_seasonal_box?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      social_links: {
        Row: {
          created_at: string
          display_order: number | null
          icon: string
          id: string
          is_visible: boolean | null
          platform: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number | null
          icon: string
          id?: string
          is_visible?: boolean | null
          platform: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          icon?: string
          id?: string
          is_visible?: boolean | null
          platform?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      stock_notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          product_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_notifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      subcategories: {
        Row: {
          category_id: string
          created_at: string
          display_order: number
          id: string
          is_hidden: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          display_order?: number
          id?: string
          is_hidden?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          display_order?: number
          id?: string
          is_hidden?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      uptime_incidents: {
        Row: {
          alert_sent_at: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          error_message: string | null
          id: string
          recovery_sent_at: string | null
          started_at: string
          status_code: number | null
          url: string
        }
        ComputedFields: never
        Insert: {
          alert_sent_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          error_message?: string | null
          id?: string
          recovery_sent_at?: string | null
          started_at?: string
          status_code?: number | null
          url: string
        }
        Update: {
          alert_sent_at?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          error_message?: string | null
          id?: string
          recovery_sent_at?: string | null
          started_at?: string
          status_code?: number | null
          url?: string
        }
        Relationships: []
      }
      uptime_monitor_state: {
        Row: {
          current_incident_id: string | null
          down_since: string | null
          id: number
          is_down: boolean
          last_checked_at: string | null
          last_error: string | null
          last_status_code: number | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          current_incident_id?: string | null
          down_since?: string | null
          id?: number
          is_down?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          last_status_code?: number | null
          updated_at?: string
          url: string
        }
        Update: {
          current_incident_id?: string | null
          down_since?: string | null
          id?: number
          is_down?: boolean
          last_checked_at?: string | null
          last_error?: string | null
          last_status_code?: number | null
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "uptime_monitor_state_current_incident_id_fkey"
            columns: ["current_incident_id"]
            isOneToOne: false
            referencedRelation: "uptime_incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activity_logs: {
        Row: {
          action_details: Json | null
          action_type: string
          created_at: string
          id: string
          page_path: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action_details?: Json | null
          action_type: string
          created_at?: string
          id?: string
          page_path?: string | null
          user_id?: string | null
        }
        Update: {
          action_details?: Json | null
          action_type?: string
          created_at?: string
          id?: string
          page_path?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_addresses: {
        Row: {
          address: string
          city: string
          created_at: string
          full_name: string
          id: string
          is_default: boolean
          label: string
          latitude: number | null
          longitude: number | null
          phone: string
          pincode: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city?: string
          created_at?: string
          full_name: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
          phone: string
          pincode: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          is_default?: boolean
          label?: string
          latitude?: number | null
          longitude?: number | null
          phone?: string
          pincode?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_notification_preferences: {
        Row: {
          created_at: string
          email_notifications: boolean | null
          id: string
          in_app_notifications: boolean | null
          user_id: string
          whatsapp_notifications: boolean | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_notifications?: boolean | null
          id?: string
          in_app_notifications?: boolean | null
          user_id: string
          whatsapp_notifications?: boolean | null
        }
        Update: {
          created_at?: string
          email_notifications?: boolean | null
          id?: string
          in_app_notifications?: boolean | null
          user_id?: string
          whatsapp_notifications?: boolean | null
        }
        Relationships: []
      }
      user_passwords: {
        Row: {
          created_at: string
          email: string | null
          id: string
          password_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          password_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          password_hash?: string
          updated_at?: string
          user_id?: string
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
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      weekly_subscriptions: {
        Row: {
          created_at: string
          email: string
          id: string
          is_active: boolean
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      whatsapp_activity_log: {
        Row: {
          body: string | null
          button_id: string | null
          channel: string | null
          created_at: string
          direction: string
          error: string | null
          event_type: string
          id: string
          language: string | null
          order_id: string | null
          order_number: string | null
          phone_number: string
          status: string | null
          success: boolean
          template_name: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          button_id?: string | null
          channel?: string | null
          created_at?: string
          direction?: string
          error?: string | null
          event_type?: string
          id?: string
          language?: string | null
          order_id?: string | null
          order_number?: string | null
          phone_number: string
          status?: string | null
          success?: boolean
          template_name?: string | null
        }
        Update: {
          body?: string | null
          button_id?: string | null
          channel?: string | null
          created_at?: string
          direction?: string
          error?: string | null
          event_type?: string
          id?: string
          language?: string | null
          order_id?: string | null
          order_number?: string | null
          phone_number?: string
          status?: string | null
          success?: boolean
          template_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_activity_log_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_bot_content: {
        Row: {
          banner_image_url: string | null
          created_at: string
          festival_greetings: NonNullable<Json>
          id: string
          quick_replies: NonNullable<Json>
          seasonal_greetings: NonNullable<Json>
          suggested_questions: NonNullable<Json>
          updated_at: string
          welcome_greeting: string
          welcome_text: string
        }
        ComputedFields: never
        Insert: {
          banner_image_url?: string | null
          created_at?: string
          festival_greetings?: NonNullable<Json>
          id?: string
          quick_replies?: NonNullable<Json>
          seasonal_greetings?: NonNullable<Json>
          suggested_questions?: NonNullable<Json>
          updated_at?: string
          welcome_greeting?: string
          welcome_text?: string
        }
        Update: {
          banner_image_url?: string | null
          created_at?: string
          festival_greetings?: NonNullable<Json>
          id?: string
          quick_replies?: NonNullable<Json>
          seasonal_greetings?: NonNullable<Json>
          suggested_questions?: NonNullable<Json>
          updated_at?: string
          welcome_greeting?: string
          welcome_text?: string
        }
        Relationships: []
      }
      whatsapp_bot_settings: {
        Row: {
          accent_color: string
          ai_greeting_style: string | null
          ai_personality: string | null
          ai_tone: string | null
          away_message: string | null
          business_address: string | null
          business_description: string | null
          business_email: string | null
          business_hours: string | null
          business_logo_url: string | null
          business_name: string
          business_phones: string[]
          business_website: string | null
          button_style: string
          created_at: string
          cross_sell_rules: string | null
          currency: string
          date_format: string
          default_language: string
          emoji_style: string
          fallback_message: string | null
          font_family: string
          greeting_message: string | null
          id: string
          notify_abandoned_cart: boolean
          notify_cancelled_order: boolean
          notify_low_stock: boolean
          notify_new_customer: boolean
          notify_new_order: boolean
          notify_payment_failed: boolean
          notify_payment_received: boolean
          primary_color: string
          recommendation_rules: string | null
          social_links: NonNullable<Json>
          support_number: string | null
          theme: string
          timezone: string
          updated_at: string
          upsell_rules: string | null
          working_hours_message: string | null
        }
        ComputedFields: never
        Insert: {
          accent_color?: string
          ai_greeting_style?: string | null
          ai_personality?: string | null
          ai_tone?: string | null
          away_message?: string | null
          business_address?: string | null
          business_description?: string | null
          business_email?: string | null
          business_hours?: string | null
          business_logo_url?: string | null
          business_name?: string
          business_phones?: string[]
          business_website?: string | null
          button_style?: string
          created_at?: string
          cross_sell_rules?: string | null
          currency?: string
          date_format?: string
          default_language?: string
          emoji_style?: string
          fallback_message?: string | null
          font_family?: string
          greeting_message?: string | null
          id?: string
          notify_abandoned_cart?: boolean
          notify_cancelled_order?: boolean
          notify_low_stock?: boolean
          notify_new_customer?: boolean
          notify_new_order?: boolean
          notify_payment_failed?: boolean
          notify_payment_received?: boolean
          primary_color?: string
          recommendation_rules?: string | null
          social_links?: NonNullable<Json>
          support_number?: string | null
          theme?: string
          timezone?: string
          updated_at?: string
          upsell_rules?: string | null
          working_hours_message?: string | null
        }
        Update: {
          accent_color?: string
          ai_greeting_style?: string | null
          ai_personality?: string | null
          ai_tone?: string | null
          away_message?: string | null
          business_address?: string | null
          business_description?: string | null
          business_email?: string | null
          business_hours?: string | null
          business_logo_url?: string | null
          business_name?: string
          business_phones?: string[]
          business_website?: string | null
          button_style?: string
          created_at?: string
          cross_sell_rules?: string | null
          currency?: string
          date_format?: string
          default_language?: string
          emoji_style?: string
          fallback_message?: string | null
          font_family?: string
          greeting_message?: string | null
          id?: string
          notify_abandoned_cart?: boolean
          notify_cancelled_order?: boolean
          notify_low_stock?: boolean
          notify_new_customer?: boolean
          notify_new_order?: boolean
          notify_payment_failed?: boolean
          notify_payment_received?: boolean
          primary_color?: string
          recommendation_rules?: string | null
          social_links?: NonNullable<Json>
          support_number?: string | null
          theme?: string
          timezone?: string
          updated_at?: string
          upsell_rules?: string | null
          working_hours_message?: string | null
        }
        Relationships: []
      }
      whatsapp_broadcast_recipients: {
        Row: {
          broadcast_id: string
          created_at: string
          error: string | null
          id: string
          phone_number: string
          sent_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          broadcast_id: string
          created_at?: string
          error?: string | null
          id?: string
          phone_number: string
          sent_at?: string | null
          status?: string
        }
        Update: {
          broadcast_id?: string
          created_at?: string
          error?: string | null
          id?: string
          phone_number?: string
          sent_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_broadcast_recipients_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_broadcasts"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_broadcasts: {
        Row: {
          audience: NonNullable<Json>
          buttons: NonNullable<Json>
          coupon_code: string | null
          created_at: string
          created_by: string | null
          failed_count: number
          id: string
          media_type: string | null
          media_url: string | null
          message_text: string
          name: string
          product_ids: string[]
          scheduled_at: string | null
          sent_at: string | null
          sent_count: number
          status: string
          template_name: string | null
          total_recipients: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: NonNullable<Json>
          buttons?: NonNullable<Json>
          coupon_code?: string | null
          created_at?: string
          created_by?: string | null
          failed_count?: number
          id?: string
          media_type?: string | null
          media_url?: string | null
          message_text: string
          name: string
          product_ids?: string[]
          scheduled_at?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          template_name?: string | null
          total_recipients?: number
          updated_at?: string
        }
        Update: {
          audience?: NonNullable<Json>
          buttons?: NonNullable<Json>
          coupon_code?: string | null
          created_at?: string
          created_by?: string | null
          failed_count?: number
          id?: string
          media_type?: string | null
          media_url?: string | null
          message_text?: string
          name?: string
          product_ids?: string[]
          scheduled_at?: string | null
          sent_at?: string | null
          sent_count?: number
          status?: string
          template_name?: string | null
          total_recipients?: number
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          assigned_to: string | null
          cart: Json | null
          conversation_state: string | null
          created_at: string | null
          customer_name: string | null
          delivery_address: string | null
          delivery_city: string | null
          delivery_label: string | null
          delivery_latitude: number | null
          delivery_longitude: number | null
          delivery_name: string | null
          delivery_phone: string | null
          delivery_pincode: string | null
          id: string
          inbox_status: string
          is_archived: boolean
          is_favorite: boolean
          is_starred: boolean
          language: string | null
          last_message_at: string | null
          last_message_text: string | null
          last_order_id: string | null
          menu_context: NonNullable<Json>
          payment_method: string | null
          phone_number: string
          profile_complete: boolean
          tags: string[]
          unread_count: number
          updated_at: string | null
          user_id: string | null
          wishlist: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          cart?: Json | null
          conversation_state?: string | null
          created_at?: string | null
          customer_name?: string | null
          delivery_address?: string | null
          delivery_city?: string | null
          delivery_label?: string | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_name?: string | null
          delivery_phone?: string | null
          delivery_pincode?: string | null
          id?: string
          inbox_status?: string
          is_archived?: boolean
          is_favorite?: boolean
          is_starred?: boolean
          language?: string | null
          last_message_at?: string | null
          last_message_text?: string | null
          last_order_id?: string | null
          menu_context?: NonNullable<Json>
          payment_method?: string | null
          phone_number: string
          profile_complete?: boolean
          tags?: string[]
          unread_count?: number
          updated_at?: string | null
          user_id?: string | null
          wishlist?: NonNullable<Json>
        }
        Update: {
          assigned_to?: string | null
          cart?: Json | null
          conversation_state?: string | null
          created_at?: string | null
          customer_name?: string | null
          delivery_address?: string | null
          delivery_city?: string | null
          delivery_label?: string | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          delivery_name?: string | null
          delivery_phone?: string | null
          delivery_pincode?: string | null
          id?: string
          inbox_status?: string
          is_archived?: boolean
          is_favorite?: boolean
          is_starred?: boolean
          language?: string | null
          last_message_at?: string | null
          last_message_text?: string | null
          last_order_id?: string | null
          menu_context?: NonNullable<Json>
          payment_method?: string | null
          phone_number?: string
          profile_complete?: boolean
          tags?: string[]
          unread_count?: number
          updated_at?: string | null
          user_id?: string | null
          wishlist?: NonNullable<Json>
        }
        Relationships: []
      }
      whatsapp_customer_notes: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note: string
          phone_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note: string
          phone_number: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
          phone_number?: string
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_faqs: {
        Row: {
          answer: string
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          question: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          question: string
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          question?: string
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_menu_items: {
        Row: {
          action_type: string
          action_value: string | null
          created_at: string
          display_order: number
          icon: string
          id: string
          is_visible: boolean
          label: string
          parent_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action_type?: string
          action_value?: string | null
          created_at?: string
          display_order?: number
          icon?: string
          id?: string
          is_visible?: boolean
          label: string
          parent_id?: string | null
          updated_at?: string
        }
        Update: {
          action_type?: string
          action_value?: string | null
          created_at?: string
          display_order?: number
          icon?: string
          id?: string
          is_visible?: boolean
          label?: string
          parent_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_menu_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_messages: {
        Row: {
          created_at: string | null
          direction: string
          id: string
          message_text: string | null
          message_type: string | null
          phone_number: string
          wa_message_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          direction: string
          id?: string
          message_text?: string | null
          message_type?: string | null
          phone_number: string
          wa_message_id?: string | null
        }
        Update: {
          created_at?: string | null
          direction?: string
          id?: string
          message_text?: string | null
          message_type?: string | null
          phone_number?: string
          wa_message_id?: string | null
        }
        Relationships: []
      }
      whatsapp_opt_outs: {
        Row: {
          created_at: string
          id: string
          opted_out: boolean
          phone_number: string
          reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          opted_out?: boolean
          phone_number: string
          reason?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          opted_out?: boolean
          phone_number?: string
          reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_templates: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          is_approved: boolean
          language: string
          notes: string | null
          status_key: string
          template_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_approved?: boolean
          language?: string
          notes?: string | null
          status_key: string
          template_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          is_approved?: boolean
          language?: string
          notes?: string | null
          status_key?: string
          template_name?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_customer_order: {
        Args: { p_order_id: string }
        Returns: Json
      }
      generate_order_number: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_preorder_queue_position: {
        Args: { p_pre_order_id: string }
        Returns: number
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
      app_role: "admin" | "customer"
      order_status:
        | "pending"
        | "confirmed"
        | "preparing"
        | "out_for_delivery"
        | "delivered"
        | "cancelled"
      payment_method: "cod" | "online"
      payment_status: "pending" | "paid" | "failed" | "refunded"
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
      app_role: ["admin", "customer"],
      order_status: [
        "pending",
        "confirmed",
        "preparing",
        "out_for_delivery",
        "delivered",
        "cancelled",
      ],
      payment_method: ["cod", "online"],
      payment_status: ["pending", "paid", "failed", "refunded"],
    },
  },
} as const
