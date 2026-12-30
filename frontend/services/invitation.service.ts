import { apiRequest } from "@/lib/api-client";
import type { CreateProjectInvitationFormInput } from "@/schemas/invitation.schema";
import type {
  AcceptInvitationResponse,
  MyPendingInvitationItem,
  ProjectInvitationRecord,
} from "@/types/dashboard";

export const invitationService = {
  createInvitation: (
    projectId: string,
    payload: CreateProjectInvitationFormInput
  ) =>
    apiRequest<ProjectInvitationRecord>(
      `/api/v1/projects/${projectId}/invitations`,
      {
        method: "POST",
        body: payload,
      }
    ),

  getMyPendingInvitations: () =>
    apiRequest<MyPendingInvitationItem[]>("/api/v1/project-invitations/me", {
      method: "GET",
    }),

  acceptInvitation: (invitationId: string) =>
    apiRequest<AcceptInvitationResponse>(
      `/api/v1/project-invitations/${invitationId}/accept`,
      {
        method: "POST",
      }
    ),

  rejectInvitation: (invitationId: string) =>
    apiRequest<ProjectInvitationRecord>(
      `/api/v1/project-invitations/${invitationId}/reject`,
      {
        method: "POST",
      }
    ),
};
