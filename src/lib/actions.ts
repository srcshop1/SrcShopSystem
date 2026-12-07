"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  checkAdminPassword,
  clearAttempts,
  createSessionToken,
  isRateLimited,
  registerFailedAttempt,
  requireAdmin,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
} from "./auth";
import { hashPassword } from "./password";
import { getBaseUrl } from "./url";
import {
  clearAllSlots,
  createLink,
  deleteAllLinks,
  deleteLink,
  getLinkNote,
  getSlots,
  listLinks,
  saveSlot,
  setSetting,
  getPasswordHash,
} from "./store";
import {
  SLOT_COUNT,
  type ActionResult,
  type CreatedLink,
  type LoginState,
} from "./types";

function isRedirectError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "Beklenmeyen bir hata oluştu.";
}

/** Yetki yoksa yönlendirmeyi yutmayalım; Next'in kendi redirect'ini çalıştırsın. */
function rethrowIfRedirect(error: unknown): void {
  if (isRedirectError(error)) throw error;
}

async function clientKey(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || headerStore.get("x-real-ip") || "local";
  return ip;
}

/* ------------------------------------------------------------------ */
/* Giriş / çıkış                                                      */
/* ------------------------------------------------------------------ */

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const password = String(formData.get("password") ?? "");
  const key = await clientKey();

  if (isRateLimited(key)) {
    return { error: "Çok fazla hatalı deneme. Lütfen 10 dakika sonra tekrar deneyin." };
  }
  if (!password) {
    return { error: "Şifre gerekli." };
  }

  let valid = false;
  try {
    valid = await checkAdminPassword(password);
  } catch (error) {
    return { error: `Veritabanına ulaşılamadı: ${errorMessage(error)}` };
  }

  if (!valid) {
    registerFailedAttempt(key);
    return { error: "Şifre hatalı." };
  }

  clearAttempts(key);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/* ------------------------------------------------------------------ */
/* Slotlar                                                            */
/* ------------------------------------------------------------------ */

export async function saveSlotAction(slotNo: number, content: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!Number.isInteger(slotNo) || slotNo < 1 || slotNo > SLOT_COUNT) {
      return { ok: false, error: "Geçersiz slot numarası." };
    }
    if (content.length > 8000) {
      return { ok: false, error: "Metin çok uzun (en fazla 8000 karakter)." };
    }
    await saveSlot(slotNo, content);
    revalidatePath("/admin");
    revalidatePath("/admin/linkler");
    return { ok: true };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

export async function clearAllSlotsAction(): Promise<ActionResult> {
  try {
    await requireAdmin();
    await clearAllSlots();
    revalidatePath("/admin");
    revalidatePath("/admin/linkler");
    return { ok: true };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

/* ------------------------------------------------------------------ */
/* Linkler                                                            */
/* ------------------------------------------------------------------ */

function newToken(): string {
  return randomBytes(24).toString("base64url");
}

export async function createLinkAction(
  slotNo: number,
  singleUse: boolean,
): Promise<ActionResult<CreatedLink>> {
  try {
    await requireAdmin();
    if (!Number.isInteger(slotNo) || slotNo < 1 || slotNo > SLOT_COUNT) {
      return { ok: false, error: "Geçersiz slot numarası." };
    }

    const [slots, links] = await Promise.all([getSlots(), listLinks()]);
    const slot = slots.find((item) => item.slot_no === slotNo);
    if (!slot || slot.content.trim().length === 0) {
      return { ok: false, error: `${slotNo}. slot boş. Önce metni kaydedin.` };
    }
    if (links.some((link) => link.slot_no === slotNo)) {
      return { ok: false, error: `${slotNo}. slot için zaten bir link var.` };
    }

    const token = newToken();
    const record = await createLink({
      token,
      slot_no: slotNo,
      content: slot.content,
      max_views: singleUse ? 1 : null,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/linkler");
    return {
      ok: true,
      data: { id: record.id, url: `${await getBaseUrl()}/l/${token}`, token, slotNo },
    };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

export async function createAllLinksAction(
  singleUse: boolean,
): Promise<ActionResult<CreatedLink[]>> {
  try {
    await requireAdmin();
    const [slots, links] = await Promise.all([getSlots(), listLinks()]);
    const used = new Set(links.map((link) => link.slot_no));
    const base = await getBaseUrl();
    const created: CreatedLink[] = [];

    for (const slot of slots) {
      if (used.has(slot.slot_no)) continue;
      if (slot.content.trim().length === 0) continue;

      const token = newToken();
      const record = await createLink({
        token,
        slot_no: slot.slot_no,
        content: slot.content,
        max_views: singleUse ? 1 : null,
      });
      created.push({ id: record.id, url: `${base}/l/${token}`, token, slotNo: slot.slot_no });
    }

    revalidatePath("/admin");
    revalidatePath("/admin/linkler");

    if (created.length === 0) return { ok: false, error: "Link oluşturulacak dolu slot yok." };
    return { ok: true, data: created };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

export async function deleteLinkAction(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    await deleteLink(id);
    revalidatePath("/admin");
    revalidatePath("/admin/linkler");
    return { ok: true };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

export async function deleteAllLinksAction(): Promise<ActionResult> {
  try {
    await requireAdmin();
    await deleteAllLinks();
    revalidatePath("/admin");
    revalidatePath("/admin/linkler");
    return { ok: true };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

/* ------------------------------------------------------------------ */
/* Ayarlar                                                            */
/* ------------------------------------------------------------------ */

export async function saveLinkNoteAction(note: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (note.length > 4000) return { ok: false, error: "Not çok uzun (en fazla 4000 karakter)." };
    await setSetting("link_note", note.trim() ? note : (await getLinkNote()));
    revalidatePath("/admin/ayarlar");
    return { ok: true };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

export async function changePasswordAction(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): Promise<ActionResult> {
  try {
    await requireAdmin();

    if (!(await checkAdminPassword(currentPassword))) {
      return { ok: false, error: "Mevcut şifre hatalı." };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: "Yeni şifre en az 6 karakter olmalı." };
    }
    if (newPassword !== confirmPassword) {
      return { ok: false, error: "Yeni şifreler birbiriyle uyuşmuyor." };
    }
    if (newPassword === currentPassword) {
      return { ok: false, error: "Yeni şifre mevcut şifreyle aynı olamaz." };
    }

    // getPasswordHash: veritabanı boşsa başlangıç şifresini yerleştirir.
    await getPasswordHash();
    await setSetting("password_hash", hashPassword(newPassword));
    return { ok: true };
  } catch (error) {
    rethrowIfRedirect(error);
    return { ok: false, error: errorMessage(error) };
  }
}

