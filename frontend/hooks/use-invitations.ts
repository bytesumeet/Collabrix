"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DASHBOARD_OVERVIEW_QUERY_KEY,
  USER_PROJECTS_QUERY_KEY,
} from "@/hooks/use-dashboard";
import {
  projectDetailsQueryKey,
  projectMembersQueryKey,
} from "@/hooks/use-projects";
import type { CreateProjectInvitationFormInput } from "@/schemas/invitation.schema";
import { invitationService } from "@/services/invitation.service";

export const MY_PENDING_INVITATIONS_QUERY_KEY = [
  "invitations",
  "me",
] as const;

export function useMyPendingInvitations(enabled = true) {
  return useQuery({
    queryKey: MY_PENDING_INVITATIONS_QUERY_KEY,
    queryFn: async () => {
      const response = await invitationService.getMyPendingInvitations();
      return response.data;
    },
    enabled,
  });
}

export function useCreateProjectInvitation(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateProjectInvitationFormInput) =>
      invitationService.createInvitation(projectId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: projectMembersQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
      ]);
    },
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      invitationService.acceptInvitation(invitationId),
    onSuccess: async (response) => {
      const projectId = response.data.invitation.projectId;
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: MY_PENDING_INVITATIONS_QUERY_KEY,
        }),
        queryClient.invalidateQueries({ queryKey: USER_PROJECTS_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: DASHBOARD_OVERVIEW_QUERY_KEY,
        }),
        queryClient.invalidateQueries({
          queryKey: projectMembersQueryKey(projectId),
        }),
        queryClient.invalidateQueries({
          queryKey: projectDetailsQueryKey(projectId),
        }),
      ]);
    },
  });
}

export function useRejectInvitation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      invitationService.rejectInvitation(invitationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: MY_PENDING_INVITATIONS_QUERY_KEY,
      });
    },
  });
}
