// Form rules, checked in the browser before saving. The server checks the same rules again.
import { z } from "zod";
import { parseDollarsToCents } from "../lib/format";
import { CONTACT_STATUSES, STAGES } from "../lib/deals";

const optionalText = z.string().trim().max(500, "This is too long");
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const organizationSchema = z.object({
  name: z.string().trim().min(1, "Enter an organization name").max(200, "Keep the name under 200 characters"),
  website: optionalText,
  industry: z.string().trim().max(100, "This is too long"),
  notes: z.string(),
});
export type OrganizationFormValues = z.infer<typeof organizationSchema>;

export const contactSchema = z.object({
  first_name: z.string().trim().min(1, "Enter a first name").max(100, "This is too long"),
  last_name: z.string().trim().max(100, "This is too long"),
  email: z
    .string()
    .trim()
    .max(200, "This is too long")
    .refine((value) => value === "" || EMAIL_PATTERN.test(value), "Enter an email address like name@company.com"),
  phone: z.string().trim().max(50, "This is too long"),
  job_title: z.string().trim().max(200, "This is too long"),
  organization_id: z.number().nullable(),
  status: z.enum(CONTACT_STATUSES),
});
export type ContactFormValues = z.infer<typeof contactSchema>;

export const dealSchema = z.object({
  name: z.string().trim().min(1, "Enter a deal name").max(200, "Keep the name under 200 characters"),
  organization_id: z.number({ error: "Choose an organization" }).nullable().refine((value): boolean => value !== null, {
    message: "Choose an organization",
  }),
  main_contact_id: z.number().nullable(),
  stage: z.enum(STAGES),
  value: z
    .string()
    .trim()
    .min(1, "Enter a value")
    .refine((value) => parseDollarsToCents(value) !== null, "Enter a value of $0 or more, like 12500"),
  probability: z
    .string()
    .trim()
    .min(1, "Enter a probability from 0 to 100")
    .refine((value) => /^\d+$/.test(value) && Number(value) <= 100, "Enter a probability from 0 to 100"),
  close_date: z.string().min(1, "Enter a close date"),
});
export type DealFormValues = z.infer<typeof dealSchema>;

export const activitySchema = z.object({
  type: z.enum(["note", "call", "email"]),
  description: z.string().trim().min(1, "Enter a description"),
  occurred_at: z.string().min(1, "Enter when it happened"),
  follow_up_date: z.string(),
});
export type ActivityFormValues = z.infer<typeof activitySchema>;
