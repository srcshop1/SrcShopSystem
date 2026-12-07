/**
 * Herkese açık yapılandırma.
 *
 * Bu iki değer tarayıcıya gitmek üzere tasarlanmıştır (Supabase "publishable" anahtarı).
 * Verileri koruyan şey anahtar değil, veritabanındaki RLS politikalarıdır:
 * tablolara yalnızca admin e-postasıyla giriş yapmış oturum erişebilir.
 * service_role / secret anahtarı bu projede HİÇ kullanılmaz.
 */
export const SUPABASE_URL = "https://lqleyxgmqttbrvpcbfsv.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_xTWFMeC7HUKLP3VSjc3B1g_GGQ9iTR6";

/** Panel girişinde kullanılan hesap. Supabase > Authentication > Users'ta bu e-posta ile kullanıcı olmalı. */
export const ADMIN_EMAIL = "admin@traproom.app";

/** GitHub Pages proje adresi /TrapRoom/ altında olduğu için build sırasında doldurulur. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
