import { z } from "zod";

export { parseValidatedParams } from "../../utils/validation.util";

export const notificationIdParamSchema = z.object({
  notificationId: z.uuid("Invalid notification ID"),
});

export type NotificationIdParamInput = z.infer<typeof notificationIdParamSchema>;
