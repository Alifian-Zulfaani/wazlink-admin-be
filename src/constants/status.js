export const TRANSACTION_STATUS = Object.freeze({
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
});

export const VALID_TRANSACTION_STATUSES = Object.values(TRANSACTION_STATUS);

export const USER_STATUS = Object.freeze({
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
});

export const VALID_USER_STATUSES = Object.values(USER_STATUS);
