import type { Metadata } from "next";
import { ProfileSettingsView } from "@/components/settings/profile-settings-view";

export const metadata: Metadata = {
  title: "Settings | Collabrix",
  description: "Manage your Collabrix profile and security settings.",
};

export default function SettingsPage() {
  return <ProfileSettingsView />;
}
