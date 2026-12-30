export type ProjectStatus = "planning" | "on_hold" | "completed";
export type ProjectRole = "project_owner" | "project_admin" | "member";
export type TaskStatus = "todo" | "in_progress" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface DashboardOverviewStats {
  totalProjects: number;
  totalTasks: number;
  tasksByStatus: {
    todo: number;
    inProgress: number;
    completed: number;
  };
  overdueTasks: number;
  dueSoonTasks: number;
}

export interface DashboardProjectItem {
  id: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
  role: ProjectRole;
  lastActivityAt?: string;
  createdAt: string;
}

export interface UserProjectItem extends DashboardProjectItem {
  ownedBy: string;
  dueDate: string | null;
  lastActivityAt: string;
  updatedAt: string;
}

export interface ProjectMemberItem {
  userId: string;
  username: string;
  role: ProjectRole;
}

export type UpdatableProjectRole = "project_admin" | "member";

export interface ProjectMemberDetail {
  id: string;
  projectId: string;
  role: ProjectRole;
  createdAt: string;
  user: {
    id: string;
    username: string;
    email: string;
  };
}

export interface ProjectDetails {
  id: string;
  title: string;
  description: string | null;
  ownedBy: string;
  status: ProjectStatus;
  dueDate: string | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  members: ProjectMemberItem[];
}

export interface ProjectTaskItem {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string | null;
  createdBy: string;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "expired"
  | "revoked";

export interface ProjectInvitationRecord {
  id: string;
  projectId: string;
  invitedBy: string;
  invitedUserId: string;
  role: ProjectRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectInvitationMutationResponse
  extends ProjectInvitationRecord {
  emailSent: boolean;
}

export interface ProjectSentInvitationItem {
  id: string;
  projectId: string;
  role: ProjectRole;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  invitedUser: {
    id: string;
    username: string;
    email: string;
  };
  invitedBy: {
    id: string;
    username: string;
  };
}

export interface MyPendingInvitationItem {
  id: string;
  status: InvitationStatus;
  createdAt: string;
  expiresAt: string;
  project: {
    id: string;
    title: string;
  };
  invitedBy: {
    id: string;
    username: string;
  };
}

export interface AcceptInvitationResponse {
  invitation: ProjectInvitationRecord;
  member: {
    id: string;
    projectId: string;
    userId: string;
    role: ProjectRole;
    createdAt: string;
    updatedAt: string;
  };
}

export interface DashboardTaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  project: {
    id: string;
    title: string;
  };
}

export interface DashboardOverviewResponse {
  overview: DashboardOverviewStats;
  recentProjects: DashboardProjectItem[];
  recentTasks: DashboardTaskItem[];
}
