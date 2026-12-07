import type { Metadata } from "next";
import { LinksPanel } from "@/components/admin/LinksPanel";

export const metadata: Metadata = { title: "Link Oluştur" };

export default function AdminLinksPage() {
  return <LinksPanel />;
}
