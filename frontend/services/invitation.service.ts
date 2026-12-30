import { apiRequest } from "@/lib/api-client";
import type { CreateProjectInvitationFormInput } from "@/schemas/invitation.schema";
import type {
  AcceptInvitationResponse,
  MyPendingInvitationItem,
  ProjectInvitationMutationResponse,
  ProjectInvitationRecord,
  ProjectSentInvitationItem,
} from "@/types/dashboard";

export const invitationService = {
  getProjectInvitations: (projectId: string) =>
    apiRequest<ProjectSentInvitationItem[]>(
      `/api/v1/projects/${projectId}/invitations`,
      {
        method: "GET",
      }
    ),

  createInvitation: (
    projectId: string,
    payload: CreateProjectInvitationFormInput
  ) =>
    apiRequest<ProjectInvitationMutationResponse>(
      `/api/v1/projects/${projectId}/invitations`,
      {
        method: "POST",
        body: payload,
      }
    ),

  resendInvitation: (projectId: string, invitationId: string) =>
    apiRequest<ProjectInvitationMutationResponse>(
      `/api/v1/projects/${projectId}/invitations/${invitationId}/resend`,
      {
        method: "POST",
      }
    ),

  revokeInvitation: (projectId: string, invitationId: string) =>
    apiRequest<ProjectInvitationRecord>(
      `/api/v1/projects/${projectId}/invitations/${invitationId}`,
      {
        method: "DELETE",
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
