import { z } from "zod";

export const TITLE_MAX_LENGTH = 100;

/** Login form validation schema. */
export const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});
export type LoginFormValues = z.infer<typeof loginSchema>;

/** Rename / title validation schema. */
export const titleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(TITLE_MAX_LENGTH, `Title must be ${TITLE_MAX_LENGTH} characters or fewer`),
});
export type TitleFormValues = z.infer<typeof titleSchema>;

/** Share-by-email validation schema. */
export const shareSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
});
export type ShareFormValues = z.infer<typeof shareSchema>;
