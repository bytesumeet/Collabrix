import type { Context } from "hono";
import { z } from "zod";
import { STATUS_CODES } from "../../constants";
import type { AppEnv } from "../../types/hono";
import { ApiError } from "../../utils/apiError.util";
import { ApiResponse } from "../../utils/apiResponse.util";
import { getCalendarDataService } from "./calendar.service";

const calendarQuerySchema = z.object({
  from: z.iso.date("Invalid from date (expected YYYY-MM-DD)").optional(),
  to: z.iso.date("Invalid to date (expected YYYY-MM-DD)").optional(),
});

export const getCalendarData = async (c: Context<AppEnv>) => {
  const user = c.get("user");
  const parsed = calendarQuerySchema.safeParse({
    from: c.req.query("from"),
    to: c.req.query("to"),
  });

  if (!parsed.success) {
    throw new ApiError(
      STATUS_CODES.BAD_REQUEST,
      parsed.error.issues[0]?.message ?? "Invalid calendar query parameters",
    );
  }

  const from = parsed.data.from
    ? new Date(`${parsed.data.from}T00:00:00.000Z`)
    : undefined;
  const to = parsed.data.to
    ? new Date(`${parsed.data.to}T23:59:59.999Z`)
    : undefined;

  const data = await getCalendarDataService(user.id, { from, to });

  return c.json(
    new ApiResponse(STATUS_CODES.OK, "Calendar data fetched successfully", data),
    STATUS_CODES.OK,
  );
};
