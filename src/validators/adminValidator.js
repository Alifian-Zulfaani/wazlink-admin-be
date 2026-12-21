import { z } from "zod";
import {
  TRANSACTION_STATUS,
  VALID_TRANSACTION_STATUSES,
  VALID_USER_STATUSES,
} from "../constants/status.js";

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

export const transactionStatusUpdateSchema = z
  .object({
    status: z.enum([TRANSACTION_STATUS.APPROVED, TRANSACTION_STATUS.REJECTED], {
      error: "Status must be APPROVED or REJECTED",
    }),
    rejectionReason: z
      .string()
      .trim()
      .max(500, "Rejection reason must be at most 500 characters")
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.status === TRANSACTION_STATUS.REJECTED && !data.rejectionReason) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rejectionReason"],
        message: "Rejection reason is required when rejecting a transaction",
      });
    }
  });

export const userStatusUpdateSchema = z.object({
  status: z.enum(VALID_USER_STATUSES, {
    error: "Status must be ACTIVE or INACTIVE",
  }),
});
