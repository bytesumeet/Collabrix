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
  dueDate?: string | null;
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
  latestSubmissionStatus?: TaskSubmissionStatus | null;
}

export interface TaskCommentItem {
  id: string;
  taskId: string;
  projectId: string;
  content: string;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
  };
}

export type TaskActivityEventType =
  | "task_created"
  | "task_updated"
  | "status_changed"
  | "priority_changed"
  | "assignee_changed"
  | "task_completed"
  | "task_reopened"
  | "submission_created"
  | "submission_resubmitted"
  | "submission_approved"
  | "submission_changes_requested";

export interface TaskActivityItem {
  id: string;
  taskId: string;
  projectId: string;
  eventType: TaskActivityEventType;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    username: string;
  };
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

export type InsightsRange = "7d" | "30d" | "all";

export interface ProjectInsightsData {
  range: InsightsRange;
  overview: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    todoTasks: number;
    overdueTasks: number;
    completionPercentage: number;
  };
  taskDistribution: {
    totalInRange: number;
    byStatus: Record<TaskStatus, number>;
    byPriority: Record<TaskPriority, number>;
    completedVsIncomplete: {
      completed: number;
      incomplete: number;
    };
  };
  deadlines: {
    overdue: number;
    dueToday: number;
    dueNext7Days: number;
    upcomingTasks: Array<{
      id: string;
      title: string;
      dueDate: string;
      priority: TaskPriority;
      status: TaskStatus;
      assigneeUsername: string | null;
    }>;
  };
  submissions: {
    total: number;
    pendingReview: number;
    approved: number;
    changesRequested: number;
  };
  teamWorkload: Array<{
    userId: string;
    username: string;
    role: ProjectRole;
    totalAssigned: number;
    completed: number;
    inProgress: number;
    todo: number;
    overdue: number;
  }>;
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

export type IncomingInvitationFilter =
  | "pending"
  | "accepted"
  | "rejected"
  | "all";

export interface MyPendingInvitationItem {
  id: string;
  role?: ProjectRole;
  status: InvitationStatus;
  createdAt: string;
  updatedAt?: string;
  expiresAt: string;
  project: {
    id: string;
    title: string;
    description?: string | null;
  };
  invitedBy: {
    id: string;
    username: string;
    email?: string;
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

export interface ActivityFeedItem {
  id: string;
  eventType: TaskActivityEventType;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: string;
    username: string;
  } | null;
  project: {
    id: string;
    title: string;
  };
  task: {
    id: string;
    title: string;
  } | null;
}

export interface DashboardOverviewResponse {
  overview: DashboardOverviewStats;
  recentProjects: DashboardProjectItem[];
  recentTasks: DashboardTaskItem[];
  recentActivity?: ActivityFeedItem[];
}

export type TaskSubmissionStatus =
  | "pending_review"
  | "approved"
  | "changes_requested";

export interface TaskSubmissionItem {
  id: string;
  taskId: string;
  projectId: string;
  description: string;
  reviewStatus: TaskSubmissionStatus;
  reviewFeedback: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  submitter: {
    id: string;
    username: string;
  };
  reviewer: {
    id: string;
    username: string;
    role?: ProjectRole | null;
  } | null;
}

export type NotificationType =
  | "project_invitation_received"
  | "project_member_added"
  | "project_member_role_changed"
  | "project_member_removed"
  | "task_assigned"
  | "task_assignment_changed"
  | "task_status_changed"
  | "task_comment_added"
  | "task_submission_received"
  | "task_submission_approved"
  | "task_submission_changes_requested"
  | "task_due_tomorrow"
  | "task_due_today"
  | "task_overdue";

export interface NotificationItem {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  message: string;
  projectId: string | null;
  taskId: string | null;
  invitationId: string | null;
  submissionId: string | null;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: string;
    username: string;
  } | null;
}

export interface WorkspaceSearchProjectResult {
  id: string;
  title: string;
  description: string | null;
  status: ProjectStatus;
}

export interface WorkspaceSearchTaskResult {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  project: {
    id: string;
    title: string;
  };
}

export interface WorkspaceSearchMemberResult {
  userId: string;
  username: string;
  email: string;
  role: ProjectRole;
  project: {
    id: string;
    title: string;
  };
}

export interface WorkspaceSearchResponse {
  projects: WorkspaceSearchProjectResult[];
  tasks: WorkspaceSearchTaskResult[];
  members: WorkspaceSearchMemberResult[];
}
