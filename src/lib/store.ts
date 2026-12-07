import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { hashPassword } from "./password";
import { DEFAULT_LINK_NOTE, SLOT_COUNT, type Slot, type SlotLink } from "./types";

/**
 * Veri katmanı.
 *
 * Supabase anahtarları tanımlıysa gerçek veritabanı (service_role) kullanılır.
 * Tanımlı değilse uygulama "demo modu"nda çalışır: veriler sadece sunucu
 * belleğinde tutulur, sunucu yeniden başlayınca silinir.
 */

const INITIAL_PASSWORD = process.env.ADMIN_INITIAL_PASSWORD || "Lolipop9901";

/* ------------------------------------------------------------------ */
/* Supabase istemcisi                                                 */
/* ------------------------------------------------------------------ */

const globalRef = globalThis as unknown as {
  __traproomSupabase?: SupabaseClient | null;
  __traproomDemo?: DemoData;
};

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
}

function supabaseKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

export function getSupabase(): SupabaseClient | null {
  if (globalRef.__traproomSupabase !== undefined) return globalRef.__traproomSupabase;
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) {
    globalRef.__traproomSupabase = null;
    return null;
  }
  globalRef.__traproomSupabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "X-Client-Info": "traproom-admin" } },
  });
  return globalRef.__traproomSupabase;
}

export function isDemoMode(): boolean {
  return getSupabase() === null;
}

function sb(): SupabaseClient {
  const client = getSupabase();
  if (!client) throw new Error("Supabase yapılandırılmadı.");
  return client;
}

function fail(context: string, error: unknown): never {
  const message =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : String(error);
  throw new Error(`${context}: ${message}`);
}

/* ------------------------------------------------------------------ */
/* Demo deposu (Supabase yoksa)                                       */
/* ------------------------------------------------------------------ */

type DemoData = {
  slots: Map<number, { content: string; updated_at: string }>;
  links: SlotLink[];
  settings: Map<string, string>;
};

function demo(): DemoData {
  if (globalRef.__traproomDemo) return globalRef.__traproomDemo;

  const slots = new Map<number, { content: string; updated_at: string }>();
  for (let i = 1; i <= SLOT_COUNT; i++) {
    slots.set(i, { content: "", updated_at: new Date().toISOString() });
  }

  const settings = new Map<string, string>();
  settings.set("password_hash", hashPassword(INITIAL_PASSWORD));
  settings.set("link_note", DEFAULT_LINK_NOTE);

  const data: DemoData = { slots, links: [], settings };
  globalRef.__traproomDemo = data;
  return data;
}

/* ------------------------------------------------------------------ */
/* Slotlar                                                            */
/* ------------------------------------------------------------------ */

export async function getSlots(): Promise<Slot[]> {
  const client = getSupabase();

  if (!client) {
    const data = demo();
    return Array.from({ length: SLOT_COUNT }, (_, index) => {
      const slotNo = index + 1;
      const row = data.slots.get(slotNo);
      return {
        slot_no: slotNo,
        content: row?.content ?? "",
        updated_at: row?.updated_at ?? null,
      };
    });
  }

  const { data, error } = await client
    .from("slots")
    .select("slot_no, content, updated_at")
    .order("slot_no", { ascending: true });

  if (error) fail("Slotlar okunamadı", error);

  const byNo = new Map<number, Slot>();
  (data ?? []).forEach((row) => {
    byNo.set(row.slot_no as number, {
      slot_no: row.slot_no as number,
      content: (row.content as string) ?? "",
      updated_at: (row.updated_at as string) ?? null,
    });
  });

  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const slotNo = index + 1;
    return byNo.get(slotNo) ?? { slot_no: slotNo, content: "", updated_at: null };
  });
}

export async function saveSlot(slotNo: number, content: string): Promise<void> {
  assertSlotNo(slotNo);
  const trimmed = content.replace(/\r\n/g, "\n");

  const client = getSupabase();
  if (!client) {
    demo().slots.set(slotNo, { content: trimmed, updated_at: new Date().toISOString() });
    return;
  }

  const { error } = await client
    .from("slots")
    .upsert(
      { slot_no: slotNo, content: trimmed, updated_at: new Date().toISOString() },
      { onConflict: "slot_no" },
    );

  if (error) fail("Slot kaydedilemedi", error);
}

export async function clearAllSlots(): Promise<void> {
  const client = getSupabase();
  if (!client) {
    const data = demo();
    for (const key of data.slots.keys()) {
      data.slots.set(key, { content: "", updated_at: new Date().toISOString() });
    }
    return;
  }

  const { error } = await client
    .from("slots")
    .update({ content: "", updated_at: new Date().toISOString() })
    .gte("slot_no", 1);

  if (error) fail("Slotlar temizlenemedi", error);
}

function assertSlotNo(slotNo: number) {
  if (!Number.isInteger(slotNo) || slotNo < 1 || slotNo > SLOT_COUNT) {
    throw new Error("Geçersiz slot numarası.");
  }
}

/* ------------------------------------------------------------------ */
/* Linkler                                                            */
/* ------------------------------------------------------------------ */

export async function listLinks(): Promise<SlotLink[]> {
  const client = getSupabase();
  if (!client) {
    return [...demo().links].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  const { data, error } = await client
    .from("slot_links")
    .select("id, token, slot_no, content, views, max_views, revoked, created_at")
    .order("created_at", { ascending: false });

  if (error) fail("Linkler okunamadı", error);
  return (data ?? []) as SlotLink[];
}

export async function createLink(input: {
  token: string;
  slot_no: number;
  content: string;
  max_views: number | null;
}): Promise<SlotLink> {
  assertSlotNo(input.slot_no);
  const now = new Date().toISOString();

  const client = getSupabase();
  if (!client) {
    const record: SlotLink = {
      id: crypto.randomUUID(),
      token: input.token,
      slot_no: input.slot_no,
      content: input.content,
      views: 0,
      max_views: input.max_views,
      revoked: false,
      created_at: now,
    };
    demo().links.push(record);
    return record;
  }

  const { data, error } = await client
    .from("slot_links")
    .insert({
      token: input.token,
      slot_no: input.slot_no,
      content: input.content,
      max_views: input.max_views,
    })
    .select("id, token, slot_no, content, views, max_views, revoked, created_at")
    .single();

  if (error || !data) fail("Link oluşturulamadı", error ?? "boş yanıt");
  return data as SlotLink;
}

export async function deleteLink(id: string): Promise<void> {
  const client = getSupabase();
  if (!client) {
    const data = demo();
    data.links = data.links.filter((link) => link.id !== id);
    return;
  }
  const { error } = await client.from("slot_links").delete().eq("id", id);
  if (error) fail("Link silinemedi", error);
}

export async function deleteAllLinks(): Promise<void> {
  const client = getSupabase();
  if (!client) {
    demo().links = [];
    return;
  }
  const { error } = await client.from("slot_links").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (error) fail("Linkler silinemedi", error);
}

export async function deleteLinksForSlot(slotNo: number): Promise<void> {
  const client = getSupabase();
  if (!client) {
    const data = demo();
    data.links = data.links.filter((link) => link.slot_no !== slotNo);
    return;
  }
  const { error } = await client.from("slot_links").delete().eq("slot_no", slotNo);
  if (error) fail("Slot linkleri silinemedi", error);
}

export async function getLinkByToken(token: string): Promise<SlotLink | null> {
  if (!token || token.length < 10 || token.length > 200) return null;

  const client = getSupabase();
  if (!client) {
    return demo().links.find((link) => link.token === token) ?? null;
  }

  const { data, error } = await client
    .from("slot_links")
    .select("id, token, slot_no, content, views, max_views, revoked, created_at")
    .eq("token", token)
    .maybeSingle();

  if (error) fail("Link okunamadı", error);
  return (data as SlotLink) ?? null;
}

export async function incrementLinkViews(id: string, currentViews: number): Promise<void> {
  const client = getSupabase();
  if (!client) {
    const link = demo().links.find((item) => item.id === id);
    if (link) link.views = currentViews + 1;
    return;
  }
  const { error } = await client
    .from("slot_links")
    .update({ views: currentViews + 1 })
    .eq("id", id);
  if (error) fail("Görüntüleme sayacı güncellenemedi", error);
}

/* ------------------------------------------------------------------ */
/* Ayarlar / şifre                                                    */
/* ------------------------------------------------------------------ */

export async function getSetting(key: string): Promise<string | null> {
  const client = getSupabase();
  if (!client) return demo().settings.get(key) ?? null;

  const { data, error } = await client
    .from("app_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();

  if (error) fail("Ayar okunamadı", error);
  return (data?.value as string) ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const client = getSupabase();
  if (!client) {
    demo().settings.set(key, value);
    return;
  }

  const { error } = await client
    .from("app_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });

  if (error) fail("Ayar kaydedilemedi", error);
}

export async function getPasswordHash(): Promise<string> {
  const existing = await getSetting("password_hash");
  if (existing && existing.length > 10) return existing;

  const hash = hashPassword(INITIAL_PASSWORD);
  await setSetting("password_hash", hash);
  return hash;
}

export async function getLinkNote(): Promise<string> {
  const note = await getSetting("link_note");
  return note && note.trim().length > 0 ? note : DEFAULT_LINK_NOTE;
}
