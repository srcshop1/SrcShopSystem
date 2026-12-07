export const SLOT_COUNT = 50;

export const DEFAULT_LINK_NOTE = [
  "Hesap Bilgilerini Değiştirmek İçin;",
  "Size verilen mail hesabı aslında yok, onu siz gmail uygulaması üzerinden oluşturup, CPM bilgilerini kendi üzerinize alabilirsiniz",
  "Profilimize Olumlu Değerlendirme Yaparsanız Çok Sevinirim ☺️",
].join("\n\n");

export type Slot = {
  slot_no: number;
  content: string;
  updated_at: string | null;
};

export type SlotLink = {
  id: string;
  token: string;
  slot_no: number;
  content: string;
  views: number;
  max_views: number | null;
  revoked: boolean;
  created_at: string;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

export type LoginState = { error?: string } | null;

export type CreatedLink = { id: string; url: string; token: string; slotNo: number };

export type SlotWithLink = Slot & { link: SlotLink | null };

export type SlotView = Slot & { updatedLabel: string };

export type LinkView = SlotLink & { createdLabel: string; url: string };
