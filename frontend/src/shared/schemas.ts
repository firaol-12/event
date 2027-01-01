import { z } from "zod";

// Validation used by forms in the web app and, later, by the API.

export const HOLD_MINUTES = 10;
export const MAX_TICKETS_PER_BOOKING = 10;

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(128, "Use at most 128 characters")
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/[0-9]/, "Include a number");

export const loginSchema = z.object({
  email: z.email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
  turnstileToken: z.string().min(1, "Complete the human check"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.email("Enter a valid email"),
  password: passwordSchema,
  accountType: z.enum(["customer", "organizer"]),
  organizationName: z.string().trim().max(120).optional(),
  turnstileToken: z.string().min(1, "Complete the human check"),
}).refine(
  (v) => v.accountType !== "organizer" || (v.organizationName?.length ?? 0) >= 2,
  { path: ["organizationName"], message: "Enter your organization name" },
);
export type RegisterInput = z.infer<typeof registerSchema>;

export const bookingSchema = z.object({
  eventId: z.string().min(1),
  quantity: z.number().int().min(1).max(MAX_TICKETS_PER_BOOKING),
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const eventFormSchema = z
  .object({
    title: z.string().trim().min(3, "Enter a title").max(120),
    description: z.string().trim().min(20, "Write at least 20 characters").max(4000),
    category: z.enum(["music", "tech", "food", "art", "sports", "business", "culture", "nightlife"]),
    startsAt: z.string().min(1, "Pick a start time"),
    endsAt: z.string().min(1, "Pick an end time"),
    venue: z.string().trim().min(2, "Enter the venue"),
    city: z.string().trim().min(2, "Enter the city"),
    minAge: z.number().int().min(0).max(99),
    requirements: z.string().max(500).optional(),
    price: z.number().min(0, "Price cannot be negative"),
    currency: z.enum(["ETB", "USD"]),
    capacity: z.number().int().min(1, "Capacity must be at least 1").max(100000),
  })
  .refine((v) => new Date(v.endsAt) > new Date(v.startsAt), {
    path: ["endsAt"],
    message: "End time must be after start time",
  });
export type EventFormInput = z.infer<typeof eventFormSchema>;

export const checkoutSchema = z.object({});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const checkInSchema = z.object({
  qrToken: z.string().trim().min(1, "Enter a ticket code").max(80),
});

export const organizerStatusSchema = z.object({
  status: z.enum(["approved", "rejected"]),
});

export const eventStatusSchema = z.object({
  status: z.enum(["published", "cancelled"]),
});

export const assistantSchema = z.object({
  message: z.string().trim().min(1).max(500),
});

export const resendVerificationSchema = z.object({
  email: z.email(),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(20).max(200),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(2, "Write a short comment").max(500),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email"),
  turnstileToken: z.string().min(1, "Complete the human check"),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
// Account settings. currentPassword is required by the API when the account has a password
// (Google-only accounts have none).
export const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
});
export type ProfileInput = z.infer<typeof profileSchema>;
export const changePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: passwordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export const changeEmailSchema = z.object({
  newEmail: z.email("Enter a valid email"),
  currentPassword: z.string().max(128).optional(),
});
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
export const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE", "Type DELETE to confirm"),
  currentPassword: z.string().max(128).optional(),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;
export const organizerProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter the organizer name").max(120),
  bio: z.string().trim().max(600, "Keep the bio under 600 characters"),
  city: z.string().trim().min(2, "Enter the city").max(60),
});
export type OrganizerProfileInput = z.infer<typeof organizerProfileSchema>;
export const organizerMessageSchema = z.object({
  body: z.string().trim().min(5, "Write at least a few words").max(2000, "Keep it under 2000 characters"),
});
export type OrganizerMessageInput = z.infer<typeof organizerMessageSchema>;
export const adminUserQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(["customer", "organizer", "admin"]).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export type AdminUserQuery = z.infer<typeof adminUserQuerySchema>;
export const adminUserUpdateSchema = z
  .object({
    suspended: z.boolean().optional(),
    /** Only admin rights are switched here; organizer accounts come from sign-up and approval */
    admin: z.boolean().optional(),
  })
  .refine((v) => v.suspended !== undefined || v.admin !== undefined, { message: "Nothing to change" });
export type AdminUserUpdate = z.infer<typeof adminUserUpdateSchema>;
export const supportStatusSchema = z.object({ resolved: z.boolean() });
export const newsletterSubscribeSchema = z.object({
  email: z.email("Enter a valid email").max(254),
  lang: z.enum(["en", "am", "om"]).default("en"),
});
export type NewsletterSubscribeInput = z.infer<typeof newsletterSubscribeSchema>;
export const newsletterTokenSchema = z.object({ token: z.string().min(20).max(200) });
