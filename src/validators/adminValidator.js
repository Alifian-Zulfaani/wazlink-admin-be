import { z } from "zod";
import {
  TRANSACTION_STATUS,
  USER_STATUS,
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

const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
};

export const transactionQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(VALID_TRANSACTION_STATUSES).optional(),
  sortBy: z.enum(["user", "amount", "paymentDate", "status"]).default("paymentDate"),
});

export const userQuerySchema = z.object({
  ...paginationFields,
  status: z.enum(VALID_USER_STATUSES).optional(),
  sortBy: z.enum(["profile", "contact", "status", "transactions", "createdAt"]).default("createdAt"),
});

export const createTransactionSchema = z.object({
  userId: z.coerce.number().int("User ID must be an integer").positive("User ID is required"),
  amount: z.coerce
    .number({ error: "Amount must be a number" })
    .positive("Amount must be greater than 0")
    .max(1000000000, "Amount exceeds maximum limit"),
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

const userBaseFields = {
  name: z
    .string({ error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  email: z.string({ error: "Email is required" }).trim().email("Invalid email format"),
  phone: z
    .string({ error: "Phone is required" })
    .trim()
    .min(8, "Phone must be at least 8 digits")
    .max(20, "Phone must be at most 20 digits")
    .regex(/^[0-9+]+$/, "Phone may only contain numbers and +"),
  status: z.enum(VALID_USER_STATUSES).default(USER_STATUS.ACTIVE),
};

export const createUserSchema = z.object(userBaseFields);

export const updateUserSchema = z.object({
  name: userBaseFields.name,
  email: userBaseFields.email,
  phone: userBaseFields.phone,
  status: z.enum(VALID_USER_STATUSES),
});

export const userStatusUpdateSchema = z.object({
  status: z.enum(VALID_USER_STATUSES, {
    error: "Status must be ACTIVE or INACTIVE",
  }),
});
