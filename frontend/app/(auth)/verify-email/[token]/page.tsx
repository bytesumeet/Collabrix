"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { VerifyEmailView } from "@/components/auth/verify-email-view";

function VerifyEmailFromParams() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === "string" ? params.token : null;
  return <VerifyEmailView token={token} />;
}

export default function VerifyEmailTokenPage() {
  return (
    <React.Suspense fallback={<VerifyEmailView token={null} />}>
      <VerifyEmailFromParams />
    </React.Suspense>
  );
}
