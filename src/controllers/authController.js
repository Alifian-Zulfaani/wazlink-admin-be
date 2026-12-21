import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { successResponse } from "../utils/response.js";

export const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body ?? {};
  const result = await authService.loginAdmin({ username, password });
  return successResponse(res, "Login successful", result);
});
