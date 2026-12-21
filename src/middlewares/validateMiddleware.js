import { AppError } from "../utils/appError.js";

const formatZodIssues = (issues) => {
  return issues
    .map((issue) => {
      const path = issue.path?.length ? `${issue.path.join(".")}: ` : "";
      return `${path}${issue.message}`;
    })
    .join("; ");
};

export const validate =
  ({ body, query, params } = {}) =>
  (req, res, next) => {
    try {
      if (params) {
        const parsedParams = params.safeParse(req.params);
        if (!parsedParams.success) {
          return next(new AppError(formatZodIssues(parsedParams.error.issues), 400));
        }
        req.params = parsedParams.data;
      }

      if (query) {
        const parsedQuery = query.safeParse(req.query);
        if (!parsedQuery.success) {
          return next(new AppError(formatZodIssues(parsedQuery.error.issues), 400));
        }
        req.validatedQuery = parsedQuery.data;
      }

      if (body) {
        const parsedBody = body.safeParse(req.body ?? {});
        if (!parsedBody.success) {
          return next(new AppError(formatZodIssues(parsedBody.error.issues), 400));
        }
        req.body = parsedBody.data;
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
