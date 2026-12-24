import type { ReactNode } from "react";
import { connection } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { ManageSidebar } from "@/components/manage-sidebar";

export const dynamic = "force-dynamic";

export default async function ManageLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  await requireAdmin();

  return (
    <div className="manage-shell">
      <ManageSidebar />
      <div className="manage-workspace">{children}</div>
    </div>
  );
}
