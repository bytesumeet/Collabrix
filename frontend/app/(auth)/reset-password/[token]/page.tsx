"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { ResetPasswordView } from "@/components/auth/reset-password-view";

function ResetPasswordFromParams() {
  const params = useParams<{ token: string }>();
  const token = typeof params?.token === "string" ? params.token : null;
  return <ResetPasswordView token={token} />;
}

export default function ResetPasswordTokenPage() {
  return (
    <React.Suspense fallback={<ResetPasswordView token={null} />}>
      <ResetPasswordFromParams />
    </React.Suspense>
  );
}
