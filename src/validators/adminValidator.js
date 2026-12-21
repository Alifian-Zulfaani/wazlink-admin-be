import { z } from "zod";
import { VALID_TRANSACTION_STATUSES, VALID_USER_STATUSES } from "../constants/status.js";

export const idParamSchema = z.object({
  id: z.coerce.number().int("ID must be an integer").positive("ID must be positive"),
});

export const filenameParamSchema = z.object({
  filename: z
    .string()
    .trim()
    .min(1, "Filename is required")
    .regex(/^[a-zA-Z0-9._-]+$/, "Invalid filename format"),
});

export const transactionQuerySchema = z.object({
  status: z.enum(VALID_TRANSACTION_STATUSES).optional(),
});

export const transactionStatusUpdateSchema = z.object({
  status: z.enum(VALID_TRANSACTION_STATUSES, {
    error: "Status must be PENDING, APPROVED, or REJECTED",
  }),
});

export const userStatusUpdateSchema = z.object({
  status: z.enum(VALID_USER_STATUSES, {
    error: "Status must be ACTIVE or INACTIVE",
  }),
});
