import { z } from "zod";

export const messageValidator = z.object({
  id: z.string().uuid(),
  text: z.string().min(1).max(1000),
  iv: z.nullable(z.string()),
  location: z.object({
    type: z.literal("Point"),
    coordinates: z.array(z.number().min(-200).max(200)),
  }),
  created_at: z.number().int(),
  receiver_id: z.string().uuid().nullable(),
  Human: z.object({
    name: z.string(),
    id: z.string(),
    x: z.nullable(z.string()),
    y: z.nullable(z.string()),
    // verified is now implicit
  }),
});
export const MessagesValidator = z.array(messageValidator);
export type Message = z.infer<typeof messageValidator>;
