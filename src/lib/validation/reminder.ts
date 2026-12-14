import { z } from "zod";

const reminderKinds = [
  "breakfast",
  "lunch",
  "dinner",
  "weigh_in",
] as const;

export const reminderSettingsSchema = z
  .object({
    reminders: z
      .array(
        z
          .object({
            kind: z.enum(reminderKinds),
            time: z
              .string()
              .regex(
                /^([01]\d|2[0-3]):[0-5]\d$/,
                "Jam harus berformat HH:mm",
              ),
            enabled: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(4),
  })
  .strict()
  .superRefine((data, ctx) => {
    const kinds = new Set<string>();
    data.reminders.forEach((reminder, index) => {
      if (kinds.has(reminder.kind)) {
        ctx.addIssue({
          code: "custom",
          message: "Jenis pengingat tidak boleh dobel",
          path: ["reminders", index, "kind"],
        });
      }
      kinds.add(reminder.kind);
    });
  });

export type ReminderSettingsInput = z.infer<typeof reminderSettingsSchema>;
