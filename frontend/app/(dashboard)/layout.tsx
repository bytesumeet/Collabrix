import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

export const instant = false;

export default function DashboardRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
