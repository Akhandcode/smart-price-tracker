const { z } = require("zod");

const createProductSchema = z.object({
  url: z.string().url("Must be a valid URL starting with http:// or https://"),
  targetPrice: z.coerce
    .number({ invalid_type_error: "Target price must be a number" })
    .positive("Target price must be greater than zero")
    .optional()
    .nullable(),
  checkInterval: z.coerce
    .number()
    .int()
    .min(60, "Check interval must be at least 60 minutes")
    .max(10080, "Check interval cannot exceed 7 days")
    .optional(),
});

const updateProductScheduleSchema = z.object({
  active: z.boolean().optional(),
  checkInterval: z.coerce
    .number()
    .int()
    .min(60, "Check interval must be at least 60 minutes")
    .max(10080, "Check interval cannot exceed 7 days")
    .optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "Provide active or checkInterval",
});

// Ensure it is exported inside curly braces
module.exports = { createProductSchema, updateProductScheduleSchema };