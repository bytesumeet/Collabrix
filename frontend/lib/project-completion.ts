import type {
  ProjectRole,
  ProjectStatus,
  ProjectTaskItem,
} from "../types/dashboard";

export function areAllProjectTasksCompleted(
  tasks?: Pick<ProjectTaskItem, "status">[]
): boolean {
  if (!tasks || tasks.length === 0) return false;
  return tasks.every((task) => task.status === "completed");
}

export function shouldSuggestProjectCompletion({
  projectStatus,
  currentUserRole,
  tasks,
  isDismissed,
}: {
  projectStatus: ProjectStatus;
  currentUserRole?: ProjectRole;
  tasks?: Pick<ProjectTaskItem, "status">[];
  isDismissed: boolean;
}): boolean {
  if (currentUserRole !== "project_owner") return false;
  if (projectStatus !== "planning") return false;
  if (!areAllProjectTasksCompleted(tasks)) return false;
  return !isDismissed;
}
