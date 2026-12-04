
import type { ReactNode } from "react";
import AdminShell from "../components/adminShell";
import "./admin.css";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
