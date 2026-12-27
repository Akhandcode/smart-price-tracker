const { z } = require('zod');
const { isAllowedHost } = require('../scrapers');

const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(5, 'Password must be at least 5 characters long')
//   .min(8, 'Password must be at least 8 characters long')
    // .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    // .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    // .regex(/[0-9]/, 'Password must contain at least one number')
    // .regex(/[\W_]/, 'Password must contain at least one special character')
});

const createProductSchema = z.object({
  url: z.string().url('Must be a valid URL').refine((val) => {
    try {
      return isAllowedHost(new URL(val).hostname);
    } catch {
      return false;
    }
  }, { message: 'Currently only supported store URLs are allowed' }),
  targetPrice: z.coerce.number().positive('Target price must be greater than 0').optional(),
  checkInterval: z.coerce.number().min(60, 'Minimum check interval is 60 minutes').optional()
});

const insightParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, "Product ID must be a number"),
});

const productParamsSchema = z.object({
  id: z.string().regex(/^\d+$/, "Product ID must be a number"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(5, "New password must be at least 5 characters long"),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1, "Password is required to delete your account"),
});

module.exports = {
  registerSchema,
  createProductSchema,
  insightParamsSchema,
  productParamsSchema,
  changePasswordSchema,
  deleteAccountSchema,
};