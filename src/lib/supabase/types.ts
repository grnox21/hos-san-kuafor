/**
 * Hand-written types mirroring supabase/migrations/0001_init.sql.
 * Regenerate with `supabase gen types typescript` once a live project exists
 * and swap this file for the generated one — keep the two in sync until then.
 */

export type AdminRole = "owner" | "admin" | "staff";
export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";

export interface StaffMember {
  id: string;
  name: string;
  slug: string;
  photo_url: string | null;
  bio: string | null;
  specialty: string | null;
  contact_number: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface StaffPhoto {
  id: string;
  staff_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
}

export interface Service {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  created_at: string;
}

export interface Appointment {
  id: string;
  staff_id: string;
  customer_id: string | null;
  start_at: string;
  end_at: string;
  status: AppointmentStatus;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  note: string | null;
  total_price: number;
  total_duration_minutes: number;
  notify_customer: boolean;
  created_by: string | null;
  created_at: string;
}

export interface AppointmentService {
  id: string;
  appointment_id: string;
  service_id: string | null;
  name: string;
  price: number;
  duration_minutes: number;
}

export interface WorkingHour {
  id: string;
  staff_id: string;
  weekday: number;
  is_closed: boolean;
  start_time: string | null;
  end_time: string | null;
}

export interface BreakTime {
  id: string;
  staff_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
}

export interface BlockedTime {
  id: string;
  staff_id: string | null;
  start_at: string;
  end_at: string;
  reason: string | null;
  created_at: string;
}

export interface GalleryImage {
  id: string;
  storage_path: string;
  alt_text: string | null;
  pages: string[];
  sort_order: number;
  created_at: string;
}

export interface SiteSetting {
  key: string;
  value: string | null;
}

export interface NotificationProviderSettings {
  id: true;
  provider: string;
  notifications_enabled: boolean;
  send_customer_confirmation: boolean;
  send_customer_reminder: boolean;
  updated_at: string;
}

export interface AdminUser {
  auth_user_id: string;
  role: AdminRole;
  staff_id: string | null;
  created_at: string;
}

// Minimal Database shape — enough for the typed client without full codegen.
export interface Database {
  public: {
    Tables: {
      staff_members: { Row: StaffMember; Insert: Partial<StaffMember>; Update: Partial<StaffMember> };
      staff_photos: { Row: StaffPhoto; Insert: Partial<StaffPhoto>; Update: Partial<StaffPhoto> };
      services: { Row: Service; Insert: Partial<Service>; Update: Partial<Service> };
      customers: { Row: Customer; Insert: Partial<Customer>; Update: Partial<Customer> };
      appointments: { Row: Appointment; Insert: Partial<Appointment>; Update: Partial<Appointment> };
      appointment_services: {
        Row: AppointmentService;
        Insert: Partial<AppointmentService>;
        Update: Partial<AppointmentService>;
      };
      working_hours: { Row: WorkingHour; Insert: Partial<WorkingHour>; Update: Partial<WorkingHour> };
      break_times: { Row: BreakTime; Insert: Partial<BreakTime>; Update: Partial<BreakTime> };
      blocked_times: { Row: BlockedTime; Insert: Partial<BlockedTime>; Update: Partial<BlockedTime> };
      gallery_images: { Row: GalleryImage; Insert: Partial<GalleryImage>; Update: Partial<GalleryImage> };
      site_settings: { Row: SiteSetting; Insert: Partial<SiteSetting>; Update: Partial<SiteSetting> };
      notification_provider_settings: {
        Row: NotificationProviderSettings;
        Insert: Partial<NotificationProviderSettings>;
        Update: Partial<NotificationProviderSettings>;
      };
      admin_users: { Row: AdminUser; Insert: Partial<AdminUser>; Update: Partial<AdminUser> };
    };
    Views: Record<string, never>;
    Functions: {
      get_available_slots: {
        Args: {
          p_staff_id: string;
          p_date: string;
          p_duration_minutes: number;
          p_slot_step_minutes?: number;
        };
        Returns: { slot_start: string }[];
      };
      create_public_appointment: {
        Args: {
          p_staff_id: string;
          p_service_ids: string[];
          p_start_at: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email: string | null;
          p_note: string | null;
          p_notify_customer?: boolean;
        };
        Returns: string;
      };
      get_staff_report: {
        Args: { p_from: string; p_to: string };
        Returns: { staff_id: string; staff_name: string; appointment_count: number; revenue: number }[];
      };
    };
    Enums: {
      admin_role: AdminRole;
      appointment_status: AppointmentStatus;
    };
  };
}
