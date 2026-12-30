export type RealtimeEventMap = {
  connected: {
    userId: string;
    connectedAt: string;
  };
  "notification:created": {
    notificationId: string;
    type: string;
  };
  "notification:read": {
    notificationId: string;
  };
  "notification:read_all": {
    updatedCount: number;
  };
  "notification:deleted": {
    notificationId: string;
  };
  "notification:cleared": {
    deletedCount: number;
  };
  "comment:created": {
    projectId: string;
    taskId: string;
    commentId: string;
  };
  "comment:updated": {
    projectId: string;
    taskId: string;
    commentId: string;
  };
  "comment:deleted": {
    projectId: string;
    taskId: string;
    commentId: string;
  };
  "submission:created": {
    projectId: string;
    taskId: string;
    submissionId: string;
  };
  "submission:reviewed": {
    projectId: string;
    taskId: string;
    submissionId: string;
    reviewStatus: string;
  };
  "task:created": {
    projectId: string;
    taskId: string;
  };
  "task:updated": {
    projectId: string;
    taskId: string;
  };
  "task:deleted": {
    projectId: string;
    taskId: string;
  };
  "activity:created": {
    projectId: string;
    taskId: string;
    eventType: string;
  };
  "project:created": {
    projectId: string;
  };
  "project:updated": {
    projectId: string;
  };
  "project:deleted": {
    projectId: string;
  };
  "membership:changed": {
    projectId: string;
    userId: string;
  };
  "invitation:updated": {
    projectId: string;
    invitationId: string;
    status: string;
  };
};

export type RealtimeEventName = keyof RealtimeEventMap;
