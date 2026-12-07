import { getSupabase } from "./supabase";
import { ADMIN_EMAIL, BASE_PATH } from "./config";
import {
  DEFAULT_LINK_NOTE,
  SLOT_COUNT,
  type Slot,
  type SlotLink,
} from "./types";

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                        */
/* ------------------------------------------------------------------ */

function fail(context: string, error: { message: string } | null): never {
  throw new Error(`${context}: ${error?.message ?? "bilinmeyen hata"}`);
}

function assertSlotNo(slotNo: number) {
  if (!Number.isInteger(slotNo) || slotNo < 1 || slotNo > SLOT_COUNT) {
    throw new Error("Geçersiz slot numarası.");
  }
}

/** 192 bit rastgele, URL güvenli token. */
export function newToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Oluşturulan linkin tam adresi (GitHub Pages alt dizini dahil). */
export function messageUrl(token: string): string {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `${origin}${BASE_PATH}/mesaj/?t=${encodeURIComponent(token)}`;
}

/* ------------------------------------------------------------------ */
/* Oturum                                                             */
/* ------------------------------------------------------------------ */

export async function signIn(password: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password,
  });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("failed to fetch") || message.includes("network")) {
      throw new Error("Sunucuya ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.");
    }
    if (message.includes("invalid login") || message.includes("invalid credentials")) {
      throw new Error(
        "Şifre hatalı ya da hesap yok. Supabase → Authentication → Users'ta admin@traproom.app kullanıcısı ve şifresi kontrol edilmeli.",
      );
    }
    if (error.message.toLowerCase().includes("email not confirmed")) {
      throw new Error("Hesap e-postası doğrulanmamış. Supabase panelinden kullanıcıyı onayla.");
    }
    throw new Error(error.message);
  }
}

export async function signOut(): Promise<void> {
  await getSupabase().auth.signOut();
}

export async function hasSession(): Promise<boolean> {
  const { data } = await getSupabase().auth.getSession();
  return Boolean(data.session);
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const supabase = getSupabase();

  // Mevcut şifreyi doğrula (yeniden giriş yaparak).
  {
    const { error } = await supabase.auth.signInWithPassword({
      email: ADMIN_EMAIL,
      password: currentPassword,
    });
    if (error) throw new Error("Mevcut şifre hatalı.");
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw new Error(error.message);
}

/* ------------------------------------------------------------------ */
/* Slotlar                                                            */
/* ------------------------------------------------------------------ */

export async function fetchSlots(): Promise<Slot[]> {
  const { data, error } = await getSupabase()
    .from("tr_slots")
    .select("slot_no, content, updated_at")
    .order("slot_no", { ascending: true });

  if (error) fail("Slotlar okunamadı", error);

  const byNo = new Map<number, Slot>();
  (data ?? []).forEach((row) => {
    byNo.set(Number(row.slot_no), {
      slot_no: Number(row.slot_no),
      content: (row.content as string) ?? "",
      updated_at: (row.updated_at as string) ?? null,
    });
  });

  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const slotNo = index + 1;
    return byNo.get(slotNo) ?? { slot_no: slotNo, content: "", updated_at: null };
  });
}

export async function saveSlot(slotNo: number, content: string): Promise<Slot> {
  assertSlotNo(slotNo);
  const updatedAt = new Date().toISOString();

  const { data, error } = await getSupabase()
    .from("tr_slots")
    .upsert(
      { slot_no: slotNo, content: content.replace(/\r\n/g, "\n"), updated_at: updatedAt },
      { onConflict: "slot_no" },
    )
    .select("slot_no, content, updated_at")
    .single();

  if (error) fail("Slot kaydedilemedi", error);
  return {
    slot_no: Number(data.slot_no),
    content: (data.content as string) ?? "",
    updated_at: (data.updated_at as string) ?? updatedAt,
  };
}

export async function clearAllSlots(): Promise<void> {
  const { error } = await getSupabase()
    .from("tr_slots")
    .update({ content: "", updated_at: new Date().toISOString() })
    .gte("slot_no", 1);

  if (error) fail("Slotlar temizlenemedi", error);
}

/* ------------------------------------------------------------------ */
/* Linkler                                                            */
/* ------------------------------------------------------------------ */

const LINK_COLUMNS = "id, token, slot_no, content, views, max_views, revoked, created_at";

export async function fetchLinks(): Promise<SlotLink[]> {
  const { data, error } = await getSupabase()
    .from("tr_links")
    .select(LINK_COLUMNS)
    .order("created_at", { ascending: false });

  if (error) fail("Linkler okunamadı", error);
  return (data ?? []) as SlotLink[];
}

export async function createLink(
  slotNo: number,
  content: string,
  singleUse: boolean,
): Promise<SlotLink> {
  assertSlotNo(slotNo);
  const token = newToken();

  const { data, error } = await getSupabase()
    .from("tr_links")
    .insert({
      token,
      slot_no: slotNo,
      content,
      max_views: singleUse ? 1 : null,
    })
    .select(LINK_COLUMNS)
    .single();

  if (error) fail("Link oluşturulamadı", error);
  return data as SlotLink;
}

export async function deleteLink(id: string): Promise<void> {
  const { error } = await getSupabase().from("tr_links").delete().eq("id", id);
  if (error) fail("Link silinemedi", error);
}

export async function deleteAllLinks(): Promise<void> {
  const { error } = await getSupabase()
    .from("tr_links")
    .delete()
    .neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) fail("Linkler silinemedi", error);
}

/* ------------------------------------------------------------------ */
/* Ayarlar                                                            */
/* ------------------------------------------------------------------ */

export async function fetchNote(): Promise<string> {
  const { data, error } = await getSupabase()
    .from("tr_settings")
    .select("value")
    .eq("key", "link_note")
    .maybeSingle();

  if (error) fail("Not okunamadı", error);
  const value = (data?.value as string) ?? "";
  return value.trim().length > 0 ? value : DEFAULT_LINK_NOTE;
}

export async function saveNote(note: string): Promise<void> {
  const { error } = await getSupabase()
    .from("tr_settings")
    .upsert({ key: "link_note", value: note, updated_at: new Date().toISOString() }, { onConflict: "key" });

  if (error) fail("Not kaydedilemedi", error);
}

/* ------------------------------------------------------------------ */
/* Herkese açık mesaj (RPC)                                           */
/* ------------------------------------------------------------------ */

export type MessageResult = {
  status: "ok" | "not_found" | "used" | "revoked";
  content: string | null;
  note: string | null;
  views: number;
  maxViews: number | null;
};

export async function fetchMessage(token: string): Promise<MessageResult> {
  const { data, error } = await getSupabase().rpc("tr_get_message", { p_token: token });
  if (error) fail("Mesaja ulaşılamadı", error);

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return { status: "not_found", content: null, note: null, views: 0, maxViews: null };
  }

  return {
    status: row.status as MessageResult["status"],
    content: (row.content as string) ?? null,
    note: (row.note as string) ?? null,
    views: Number(row.view_count ?? 0),
    maxViews:
      row.max_view_count === null || row.max_view_count === undefined ? null : Number(row.max_view_count),
  };
}
