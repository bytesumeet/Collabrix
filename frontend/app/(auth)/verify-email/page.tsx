"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { VerifyEmailView } from "@/components/auth/verify-email-view";

function VerifyEmailFromQuery() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  return <VerifyEmailView token={token} />;
}

export default function VerifyEmailPage() {
  return (
    <React.Suspense fallback={<VerifyEmailView token={null} />}>
      <VerifyEmailFromQuery />
    </React.Suspense>
  );
}
