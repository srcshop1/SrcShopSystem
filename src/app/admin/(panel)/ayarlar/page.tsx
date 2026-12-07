import type { Metadata } from "next";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
import { StoreError } from "@/components/admin/StoreError";
import { getLinkNote } from "@/lib/store";

export const metadata: Metadata = { title: "Ayarlar" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  let note: string;

  try {
    note = await getLinkNote();
  } catch (error) {
    return <StoreError message={error instanceof Error ? error.message : String(error)} />;
  }

  return <SettingsPanel initialNote={note} />;
}
