"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { ResetPasswordView } from "@/components/auth/reset-password-view";

function ResetPasswordFromQuery() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  return <ResetPasswordView token={token} />;
}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={<ResetPasswordView token={null} />}>
      <ResetPasswordFromQuery />
    </React.Suspense>
  );
}
