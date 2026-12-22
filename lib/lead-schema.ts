import { z } from "zod";

export const leadRequestSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  phone: z.string().trim().min(10).max(20).refine((value) => {
    const digits = value.replace(/\D/g, "");
    return /^(?:[6-9]\d{9}|91[6-9]\d{9})$/.test(digits);
  }, "Enter a valid Indian mobile number."),
  city: z.string().trim().min(2, "Enter your city.").max(120),
  material: z.string().trim().min(2, "Enter the material you want to sell.").max(160),
  quantity: z.coerce.number().finite().positive().max(999999999.999).refine((value) => Math.abs(value * 1000 - Math.round(value * 1000)) < 1e-7, "Use up to three decimal places."),
  unit: z.enum(["kg", "tonne"]),
  consent: z.literal(true, { error: "Consent is required to submit this request." }),
  website: z.string().max(0).optional(),
});

export type LeadRequest = z.infer<typeof leadRequestSchema>;
