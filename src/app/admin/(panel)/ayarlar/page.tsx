import type { Metadata } from "next";
import { SettingsPanel } from "@/components/admin/SettingsPanel";

export const metadata: Metadata = { title: "Ayarlar" };

export default function AdminSettingsPage() {
  return <SettingsPanel />;
}
