import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiError } from "../../utils/apiError.util";
import { ApiResponse } from "../../utils/apiResponse.util";
import { taskIdParamSchema } from "../tasks/task.validation";
import {
  approveTaskSubmissionService,
  createTaskSubmissionService,
  getTaskSubmissionByIdService,
  getTaskSubmissionsService,
  requestChangesTaskSubmissionService,
  resubmitTaskSubmissionService,
} from "./taskSubmission.service";
import {
  approveTaskSubmissionSchema,
  createTaskSubmissionSchema,
  parseValidatedBody,
  parseValidatedParams,
  requestChangesTaskSubmissionSchema,
  resubmitTaskSubmissionSchema,
  taskSubmissionParamSchema,
} from "./taskSubmission.validation";

export const getTaskSubmissions = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const submissions = await getTaskSubmissionsService(
    projectId,
    taskId,
    user.id,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Task submissions fetched successfully",
      submissions,
    ),
    STATUS_CODES.OK,
  );
};

export const getTaskSubmissionById = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId, submissionId } = parseValidatedParams(
    c,
    taskSubmissionParamSchema,
  );
  const submission = await getTaskSubmissionByIdService(
    projectId,
    taskId,
    submissionId,
    user.id,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Task submission fetched successfully",
      submission,
    ),
    STATUS_CODES.OK,
  );
};

export const createTaskSubmission = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId } = parseValidatedParams(c, taskIdParamSchema);
  const { description } = await parseValidatedBody(
    c,
    createTaskSubmissionSchema,
  );
  const submission = await createTaskSubmissionService(
    projectId,
    taskId,
    user.id,
    description,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.CREATED,
      "Work submitted successfully",
      submission,
    ),
    STATUS_CODES.CREATED,
  );
};

export const resubmitTaskSubmission = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId, submissionId } = parseValidatedParams(
    c,
    taskSubmissionParamSchema,
  );
  const { description } = await parseValidatedBody(
    c,
    resubmitTaskSubmissionSchema,
  );
  const submission = await resubmitTaskSubmissionService(
    projectId,
    taskId,
    submissionId,
    user.id,
    description,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Work resubmitted successfully",
      submission,
    ),
    STATUS_CODES.OK,
  );
};

export const approveTaskSubmission = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId, submissionId } = parseValidatedParams(
    c,
    taskSubmissionParamSchema,
  );

  let feedback: string | undefined;
  const rawBody = await c.req.text();
  if (rawBody.trim().length > 0) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      throw new ApiError(STATUS_CODES.BAD_REQUEST, "Invalid JSON payload");
    }
    const validated = approveTaskSubmissionSchema.safeParse(parsedJson);
    if (!validated.success) {
      const firstIssue = validated.error.issues[0];
      return c.json(
        {
          statusCode: STATUS_CODES.BAD_REQUEST,
          message: firstIssue?.message ?? "Invalid request body",
          data: null,
          success: false,
        },
        STATUS_CODES.BAD_REQUEST,
      );
    }
    feedback = validated.data.feedback;
  }

  const submission = await approveTaskSubmissionService(
    projectId,
    taskId,
    submissionId,
    user.id,
    feedback,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Submission approved successfully",
      submission,
    ),
    STATUS_CODES.OK,
  );
};

export const requestChangesTaskSubmission = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const { projectId, taskId, submissionId } = parseValidatedParams(
    c,
    taskSubmissionParamSchema,
  );
  const { feedback } = await parseValidatedBody(
    c,
    requestChangesTaskSubmissionSchema,
  );
  const submission = await requestChangesTaskSubmissionService(
    projectId,
    taskId,
    submissionId,
    user.id,
    feedback,
  );

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Changes requested for submission",
      submission,
    ),
    STATUS_CODES.OK,
  );
};
