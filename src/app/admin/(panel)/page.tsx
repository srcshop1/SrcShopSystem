import type { Metadata } from "next";
import { SlotsPanel } from "@/components/admin/SlotsPanel";

export const metadata: Metadata = { title: "Bilgi Yükle" };

export default function AdminSlotsPage() {
  return <SlotsPanel />;
}
