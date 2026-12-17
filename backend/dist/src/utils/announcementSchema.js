import { z } from "zod";
export const updateAnnouncementSchema = z
    .object({
    text: z
        .string()
        .trim()
        .min(1, "Announcement text is required.")
        .max(200, "Announcement text cannot exceed 200 characters.")
        .optional(),
    visible: z.boolean().optional(),
})
    .refine((data) => data.text !== undefined || data.visible !== undefined, {
    message: "Provide announcement text or visibility.",
});
