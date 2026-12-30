import type { Context } from "hono";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiError } from "../../utils/apiError.util";
import { ApiResponse } from "../../utils/apiResponse.util";
import { searchWorkspaceService } from "./search.service";
import { searchQuerySchema } from "./search.validation";

export const searchWorkspace = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const rawQuery = c.req.query("q");

  const parsed = searchQuerySchema.safeParse({ q: rawQuery });
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      firstIssue?.message ?? "Invalid search query",
    );
  }

  const results = await searchWorkspaceService(user.id, parsed.data.q);

  return c.json(
    new ApiResponse(
      STATUS_CODES.OK,
      "Search results fetched successfully",
      results,
    ),
    STATUS_CODES.OK,
  );
};
