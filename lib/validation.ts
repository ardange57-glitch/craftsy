import { z } from "zod";

const trimmed = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be under ${max} characters`);

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .email("Enter a valid email address");

export const signUpSchema = z
  .object({
    fullName: trimmed(2, 80, "Full name"),
    email: emailSchema,
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(72, "Password must be under 72 characters")
      .regex(/[A-Za-z]/, "Password must include a letter")
      .regex(/[0-9]/, "Password must include a number"),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const profileSchema = z.object({
  fullName: trimmed(2, 80, "Full name"),
  phone: z
    .string()
    .trim()
    .regex(/^$|^(\+91[\s-]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number")
    .optional()
    .or(z.literal("")),
  avatarUrl: z
    .string()
    .trim()
    .max(600, "Image URL is too long")
    .optional()
    .or(z.literal("")),
});

export const creatorProfileSchema = z.object({
  headline: trimmed(10, 100, "Headline"),
  bio: trimmed(40, 1500, "Bio"),
  city: trimmed(2, 60, "City"),
  skills: z
    .array(z.string().trim().min(1, "Skill cannot be empty").max(40, "Skill is too long"))
    .min(1, "Add at least one skill")
    .max(10, "Add up to 10 skills"),
});

const packageSchema = z.object({
  name: trimmed(2, 40, "Package name"),
  description: trimmed(0, 300, "Package description"),
  priceInr: z
    .number({ error: "Enter a price" })
    .int("Price must be a whole number")
    .min(49, "Minimum price is ₹49")
    .max(500000, "Maximum price is ₹5,00,000"),
  deliveryDays: z
    .number({ error: "Enter delivery time" })
    .int("Delivery time must be a whole number")
    .min(1, "Minimum 1 day")
    .max(90, "Maximum 90 days"),
  revisions: z
    .number({ error: "Enter revisions" })
    .int("Revisions must be a whole number")
    .min(0, "Minimum 0 revisions")
    .max(20, "Maximum 20 revisions"),
  features: z
    .array(z.string().trim().min(1, "Feature cannot be empty").max(90, "Feature is too long"))
    .max(10, "Add up to 10 features"),
});

export const serviceSchema = z.object({
  title: trimmed(5, 100, "Title"),
  categoryId: z.string().trim().min(1, "Choose a category"),
  description: trimmed(40, 4000, "Description"),
  tags: z
    .array(z.string().trim().min(1).max(24))
    .max(8, "Add up to 8 tags"),
  thumbnailUrl: z.string().trim().max(600).optional().or(z.literal("")),
  galleryUrls: z.array(z.string().trim().min(1).max(600)).max(6).optional(),
  packages: z.object({
    basic: packageSchema,
    standard: packageSchema,
    premium: packageSchema,
  }),
});

export const orderCheckoutSchema = z.object({
  serviceId: z.string().trim().min(1, "Service is required"),
  packageId: z.string().trim().min(1, "Choose a package"),
  requirements: trimmed(20, 2000, "Project requirements"),
});

export const reviewSchema = z.object({
  orderId: z.string().trim().min(1),
  rating: z
    .number({ error: "Choose a rating" })
    .int()
    .min(1, "Choose a rating")
    .max(5, "Rating must be between 1 and 5"),
  comment: trimmed(10, 1000, "Review"),
});

export const revisionRequestSchema = z.object({
  orderId: z.string().trim().min(1),
  message: trimmed(10, 1000, "Revision note"),
});

export const deliverOrderSchema = z.object({
  orderId: z.string().trim().min(1),
  message: z.string().trim().max(1000, "Message must be under 1000 characters"),
});

export const orderMessageSchema = z.object({
  orderId: z.string().trim().min(1),
  body: trimmed(1, 1000, "Message"),
});

export const portfolioItemSchema = z.object({
  title: trimmed(2, 80, "Title"),
  description: z
    .string()
    .trim()
    .max(300, "Description must be under 300 characters")
    .optional()
    .or(z.literal("")),
  mediaType: z.enum(["image", "video"]),
  mediaUrl: z.string().trim().min(1, "Upload a file first").max(600),
});

export const orderCancelSchema = z.object({
  orderId: z.string().trim().min(1),
  reason: z.string().trim().max(300).optional().or(z.literal("")),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type CreatorProfileInput = z.infer<typeof creatorProfileSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
export type OrderCheckoutInput = z.infer<typeof orderCheckoutSchema>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type RevisionRequestInput = z.infer<typeof revisionRequestSchema>;
export type DeliverOrderInput = z.infer<typeof deliverOrderSchema>;
export type OrderMessageInput = z.infer<typeof orderMessageSchema>;
export type PortfolioItemInput = z.infer<typeof portfolioItemSchema>;

export function firstFieldError(error: z.ZodError) {
  const flattened = error.flatten();
  const fieldErrors = Object.fromEntries(
    Object.entries(flattened.fieldErrors).filter(
      (entry): entry is [string, string[]] => Array.isArray(entry[1]),
    ),
  );
  const firstMessage =
    flattened.formErrors[0] ??
    Object.values(fieldErrors).flat()[0] ??
    "Please check the highlighted fields";
  return { error: firstMessage, fieldErrors };
}
