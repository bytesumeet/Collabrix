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
