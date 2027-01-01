import { apiRequest } from "@/lib/api-client";
import type { CreateProjectInvitationFormInput } from "@/schemas/invitation.schema";
import type {
  AcceptInvitationResponse,
  IncomingInvitationFilter,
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

  getMyPendingInvitations: (status: IncomingInvitationFilter = "pending") => {
    const query = status === "pending" ? "" : `?status=${status}`;
    return apiRequest<MyPendingInvitationItem[]>(
      `/api/v1/project-invitations/me${query}`,
      {
        method: "GET",
      }
    );
  },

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
