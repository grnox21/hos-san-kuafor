/**
 * Hand-written types mirroring supabase/migrations/0001_init.sql.
 * Regenerate with `supabase gen types typescript` once a live project exists
 * and swap this file for the generated one — keep the two in sync until then.
 */

export type AdminRole = "owner" | "admin" | "staff";
export type AppointmentStatus = "pending" | "confirmed" | "completed" | "cancelled" | "no_show";

export type StaffMember = {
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

export type StaffPhoto = {
  id: string;
  staff_id: string;
  storage_path: string;
  sort_order: number;
  created_at: string;
}

export type Service = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  duration_minutes: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export type Customer = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  created_at: string;
}

export type Appointment = {
  id: string;
  staff_id: string;
  customer_id: string | null;
  start_at: string;
  end_at: string;
  status: AppointmentStatus;
  // Null until a hold (hold_expires_at set) is confirmed.
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  note: string | null;
  total_price: number;
  total_duration_minutes: number;
  notify_customer: boolean;
  created_by: string | null;
  created_at: string;
  /** Set while this row is an unconfirmed hold; null once confirmed. */
  hold_expires_at: string | null;
  reminder_sent_at: string | null;
}

export type AppointmentService = {
  id: string;
  appointment_id: string;
  service_id: string | null;
  name: string;
  price: number;
  duration_minutes: number;
}

export type WorkingHour = {
  id: string;
  staff_id: string;
  weekday: number;
  is_closed: boolean;
  start_time: string | null;
  end_time: string | null;
}

export type BreakTime = {
  id: string;
  staff_id: string;
  weekday: number;
  start_time: string;
  end_time: string;
}

export type BlockedTime = {
  id: string;
  staff_id: string | null;
  start_at: string;
  end_at: string;
  reason: string | null;
  created_at: string;
}

export type GalleryImage = {
  id: string;
  storage_path: string;
  alt_text: string | null;
  pages: string[];
  sort_order: number;
  created_at: string;
}

export type SiteSetting = {
  key: string;
  value: string | null;
}

export type NotificationProviderSettings = {
  id: true;
  provider: string;
  notifications_enabled: boolean;
  send_customer_confirmation: boolean;
  send_customer_reminder: boolean;
  updated_at: string;
}

export type AdminUser = {
  auth_user_id: string;
  role: AdminRole;
  staff_id: string | null;
  created_at: string;
}

type NoRelationships = { Relationships: [] };
type Table<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row> } & NoRelationships;

// Minimal Database shape — enough for the typed client without full codegen.
export type Database = {
  public: {
    Tables: {
      staff_members: Table<StaffMember>;
      staff_photos: Table<StaffPhoto>;
      services: Table<Service>;
      customers: Table<Customer>;
      appointments: Table<Appointment>;
      appointment_services: Table<AppointmentService>;
      working_hours: Table<WorkingHour>;
      break_times: Table<BreakTime>;
      blocked_times: Table<BlockedTime>;
      gallery_images: Table<GalleryImage>;
      site_settings: Table<SiteSetting>;
      notification_provider_settings: Table<NotificationProviderSettings>;
      admin_users: Table<AdminUser>;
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
      create_appointment_hold: {
        Args: { p_staff_id: string; p_service_ids: string[]; p_start_at: string };
        Returns: {
          appointment_id: string;
          hold_expires_at: string;
          total_price: number;
          total_duration_minutes: number;
        }[];
      };
      confirm_appointment_hold: {
        Args: {
          p_appointment_id: string;
          p_customer_name: string;
          p_customer_phone: string;
          p_customer_email: string | null;
          p_note: string | null;
          p_notify_customer?: boolean;
        };
        Returns: string;
      };
      release_appointment_hold: {
        Args: { p_appointment_id: string };
        Returns: undefined;
      };
      release_expired_holds: {
        Args: Record<string, never>;
        Returns: number;
      };
    };
    Enums: {
      admin_role: AdminRole;
      appointment_status: AppointmentStatus;
    };
  };
}
