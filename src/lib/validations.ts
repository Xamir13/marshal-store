import { z } from "zod";

export const phoneRegex = /^09\d{9}$/;

export const phoneField = z
  .string()
  .trim()
  .regex(phoneRegex, "شماره موبایل باید ۱۱ رقم بوده و با ۰۹ شروع شود");

export const nameField = (label: string) =>
  z
    .string()
    .trim()
    .min(2, `${label} باید حداقل ۲ حرف باشد`)
    .max(50, `${label} حداکثر ۵۰ حرف است`);

export const passwordField = z
  .string()
  .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
  .max(72, "رمز عبور حداکثر ۷۲ کاراکتر است")
  .regex(/[a-zA-Z]/, "رمز عبور باید حداقل شامل یک حرف انگلیسی باشد")
  .regex(/\d/, "رمز عبور باید حداقل شامل یک عدد باشد");

export const registerSchema = z
  .object({
    firstName: nameField("نام"),
    lastName: nameField("نام خانوادگی"),
    phone: phoneField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "رمز عبور و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  phone: phoneField,
  password: z.string().min(1, "رمز عبور را وارد کنید"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "رمز عبور فعلی را وارد کنید"),
    newPassword: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "رمز عبور جدید و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  });

/** Phone change + profile edit; requires the current password as verification. */
export const profileUpdateSchema = z.object({
  firstName: nameField("نام"),
  lastName: nameField("نام خانوادگی"),
  phone: phoneField,
  currentPassword: z.string().min(1, "رمز عبور فعلی را وارد کنید"),
});

/**
 * Account self-deletion: identity is re-verified with the current password so
 * nobody can delete an account from an unlocked device.
 */
export const deleteAccountSchema = z.object({
  password: z.string().min(1, "برای تأیید حذف حساب، رمز عبور خود را وارد کنید"),
});

export const contactMethodValues = ["PHONE", "MESSAGING_APP"] as const;

export const contactRequestSchema = z.object({
  firstName: nameField("نام"),
  lastName: nameField("نام خانوادگی"),
  phone: phoneField,
  subject: z
    .string()
    .trim()
    .min(3, "موضوع درخواست باید حداقل ۳ حرف باشد")
    .max(120, "موضوع درخواست حداکثر ۱۲۰ حرف است"),
  productId: z.string().trim().max(80).optional().nullable(),
  message: z
    .string()
    .trim()
    .min(10, "متن پیام باید حداقل ۱۰ حرف باشد")
    .max(2000, "متن پیام حداکثر ۲۰۰۰ حرف است"),
  contactMethod: z.enum(contactMethodValues, {
    message: "روش تماس را انتخاب کنید",
  }),
});

export const inquiryCreateSchema = z.object({
  note: z.string().trim().max(1000).optional().nullable(),
  phone: phoneField.optional(),
  shippingAddressExtra: z.string().trim().min(5, "آدرس تکمیلی باید حداقل ۵ حرف باشد").max(500, "آدرس تکمیلی حداکثر ۵۰۰ حرف است"),
  deliveryDate: z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/, "تاریخ ارسال معتبر نیست"),
});

// ---------------------------------------------------------------------------
// Support center (customer <-> admin messaging)
// ---------------------------------------------------------------------------

export const supportStatusValues = [
  "NEW",
  "OPEN",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
] as const;

export const supportMessageSchema = z
  .object({
    body: z.string().trim().max(5000, "متن پیام حداکثر ۵۰۰۰ کاراکتر است"),
    hasAttachment: z.boolean(),
  })
  .refine((data) => data.hasAttachment || data.body.length > 0, {
    message: "متن پیام را بنویسید یا یک فایل پیوست کنید",
    path: ["body"],
  });

export const supportStatusSchema = z.object({
  status: z.enum(supportStatusValues, {
    message: "وضعیت گفتگو انتخاب‌شده معتبر نیست",
  }),
});

export type SupportMessageInput = z.infer<typeof supportMessageSchema>;
export type SupportStatusInput = z.infer<typeof supportStatusSchema>;

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ContactRequestInput = z.infer<typeof contactRequestSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
