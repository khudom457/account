import type { Metadata } from "next";
import { AdminSetupPage } from "@/components/admin-access";

export const metadata: Metadata = {
  title: "Activate administrator | SOAHOEM Store",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function AdminSetup() { return <AdminSetupPage />; }
