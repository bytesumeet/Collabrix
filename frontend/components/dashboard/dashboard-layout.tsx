"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RiLoader4Line } from "@remixicon/react";
import { CollabrixLogo } from "@/components/landing/collabrix-logo";
import { MotionProvider } from "@/components/landing/motion-primitives";
import { CustomScrollbar } from "@/components/ui/custom-scrollbar";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { MobileSidebar } from "@/components/dashboard/mobile-sidebar";
import { Sidebar } from "@/components/dashboard/sidebar";
import { useCurrentUser } from "@/hooks/use-auth";
import { useRealtimeUpdates } from "@/hooks/use-realtime";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: user, isPending, isError } = useCurrentUser();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const mainRef = React.useRef<HTMLElement>(null);

  useRealtimeUpdates(user?.id ?? null);

  React.useEffect(() => {
    if (!isPending && (isError || !user)) {
      router.replace("/sign-in");
    }
  }, [isPending, isError, user, router]);

  if (isPending || isError || !user) {
    return (
      <div className="marketing-theme flex min-h-screen flex-col items-center justify-center gap-4 bg-background text-foreground">
        <CollabrixLogo />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <RiLoader4Line className="size-4 animate-spin text-primary" aria-hidden="true" />
          <span>
            {isPending
              ? "Verifying your session..."
              : "Redirecting to sign in..."}
          </span>
        </div>
      </div>
    );
  }

  return (
    <MotionProvider>
      <div className="marketing-theme flex min-h-screen bg-background text-foreground lg:h-screen lg:overflow-hidden">
        <Sidebar collapsed={sidebarCollapsed} />
        <MobileSidebar
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
        />

        <div className="relative flex min-w-0 flex-1 flex-col lg:overflow-hidden">
          <DashboardHeader
            user={user}
            collapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
            onOpenMobileSidebar={() => setMobileOpen(true)}
          />

          <div className="relative flex min-h-0 flex-1">
            <main
              ref={mainRef}
              className="no-native-scrollbar flex-1 p-4 motion-safe:scroll-smooth sm:p-6 lg:overflow-y-auto lg:overscroll-none lg:p-8"
            >
              <div className="mx-auto w-full max-w-6xl">{children}</div>
            </main>

            <CustomScrollbar containerRef={mainRef} />
          </div>
        </div>
      </div>
    </MotionProvider>
  );
}
