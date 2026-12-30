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
  createdAt: string;
}

export interface UserProjectItem extends DashboardProjectItem {
  ownedBy: string;
  dueDate: string | null;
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
