import { describe, expect, it } from "bun:test";
import {
  areAllProjectTasksCompleted,
  shouldSuggestProjectCompletion,
} from "../../../../frontend/lib/project-completion";
import { useCompletionSuggestionStore } from "../../../../frontend/stores/completion-suggestion.store";

describe("Project Completion Suggestion logic", () => {
  it("1. does not suggest when project has zero tasks", () => {
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "project_owner",
        tasks: [],
        isDismissed: false,
      })
    ).toBe(false);
  });

  it("2. does not suggest when project has incomplete tasks", () => {
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "project_owner",
        tasks: [{ status: "completed" }, { status: "in_progress" }],
        isDismissed: false,
      })
    ).toBe(false);
  });

  it("3. suggests to Project Owner when project is planning and all tasks are completed", () => {
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "project_owner",
        tasks: [{ status: "completed" }, { status: "completed" }],
        isDismissed: false,
      })
    ).toBe(true);
  });

  it("4. respects dismissal when owner clicks Cancel", () => {
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "project_owner",
        tasks: [{ status: "completed" }],
        isDismissed: true,
      })
    ).toBe(false);
  });

  it("6. never suggests to Project Admin or Member", () => {
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "project_admin",
        tasks: [{ status: "completed" }],
        isDismissed: false,
      })
    ).toBe(false);

    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "member",
        tasks: [{ status: "completed" }],
        isDismissed: false,
      })
    ).toBe(false);
  });

  it("7 & 8. resets dismissal when a task is reopened and allows a new suggestion when all tasks complete again", () => {
    const projectId = "proj-123";
    const store = useCompletionSuggestionStore.getState();

    store.dismissProject(projectId);
    expect(
      useCompletionSuggestionStore.getState().dismissedByProjectId[projectId]
    ).toBe(true);

    // Task reopened -> incomplete -> clearDismissal
    const allCompletedAfterReopen = areAllProjectTasksCompleted([
      { status: "completed" },
      { status: "todo" },
    ]);
    expect(allCompletedAfterReopen).toBe(false);
    if (!allCompletedAfterReopen) {
      store.clearDismissal(projectId);
    }

    expect(
      useCompletionSuggestionStore.getState().dismissedByProjectId[projectId]
    ).toBeUndefined();

    // All tasks completed again -> suggestion appears
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "planning",
        currentUserRole: "project_owner",
        tasks: [{ status: "completed" }, { status: "completed" }],
        isDismissed: Boolean(
          useCompletionSuggestionStore.getState().dismissedByProjectId[projectId]
        ),
      })
    ).toBe(true);
  });

  it("9. never suggests when project is already completed (or on_hold)", () => {
    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "completed",
        currentUserRole: "project_owner",
        tasks: [{ status: "completed" }],
        isDismissed: false,
      })
    ).toBe(false);

    expect(
      shouldSuggestProjectCompletion({
        projectStatus: "on_hold",
        currentUserRole: "project_owner",
        tasks: [{ status: "completed" }],
        isDismissed: false,
      })
    ).toBe(false);
  });
});
