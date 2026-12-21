import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { successResponse } from "../utils/response.js";

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginAdmin(req.body);
  return successResponse(res, "Login successful", result);
});

export const getMe = asyncHandler(async (req, res) => {
  const admin = await authService.getAdminProfile(req.user.id);
  return successResponse(res, "Profile retrieved", admin);
});

export const updateMe = asyncHandler(async (req, res) => {
  const updated = await authService.updateAdminProfile(req.user.id, req.body);
  return successResponse(res, "Profile updated successfully", updated);
});

export const updatePassword = asyncHandler(async (req, res) => {
  const result = await authService.changeAdminPassword(req.user.id, req.body);
  return successResponse(res, "Password updated successfully", result);
});
