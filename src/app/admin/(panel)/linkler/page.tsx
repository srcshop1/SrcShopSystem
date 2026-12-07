import type { Metadata } from "next";
import { LinksPanel } from "@/components/admin/LinksPanel";
import { StoreError } from "@/components/admin/StoreError";
import { formatDateTime } from "@/lib/format";
import { getSlots, listLinks } from "@/lib/store";
import type { LinkView, SlotView } from "@/lib/types";
import { getBaseUrl } from "@/lib/url";

export const metadata: Metadata = { title: "Link Oluştur" };
export const dynamic = "force-dynamic";

export default async function AdminLinksPage() {
  let slots: SlotView[];
  let links: LinkView[];

  try {
    const [slotRows, linkRows, base] = await Promise.all([getSlots(), listLinks(), getBaseUrl()]);
    slots = slotRows.map((slot) => ({ ...slot, updatedLabel: formatDateTime(slot.updated_at) }));
    links = linkRows.map((link) => ({
      ...link,
      createdLabel: formatDateTime(link.created_at),
      url: `${base}/l/${link.token}`,
    }));
  } catch (error) {
    return <StoreError message={error instanceof Error ? error.message : String(error)} />;
  }

  return <LinksPanel slots={slots} links={links} />;
}
