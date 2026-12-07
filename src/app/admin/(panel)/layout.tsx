"use client";

import { AdminGate } from "@/components/admin/AdminGate";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="container admin-shell">
      <AdminSidebar />
      <div className="admin-body">
        <AdminGate>{children}</AdminGate>
      </div>
    </div>
  );
}
