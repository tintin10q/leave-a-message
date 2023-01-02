import { z } from "zod";

export const tokenParser = z.object({
  iat: z.number(),
  exp: z.number(),
  iss: z.literal("leaveamessage.app"),
  aud: z.string().uuid(),
});

export type JWTTokenPayload = z.infer<typeof tokenParser>;

