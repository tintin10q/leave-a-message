import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
import { z } from "zod";

export default defineEventHandler(async (event) => {
  if (!event.context.authenticated) {
    event.node.res.statusCode = 401;

    return { message: event.context.notauthenticatedreason} as const;
  }
  const human_id = event.context.human_id;
  try {
    return fetchMe(human_id);
  } catch (e) {
    if (e === "Could not find human") {
      event.node.res.statusCode = 404;
      console.log("Someone made a me request without the human existing, wtf"); // nice copilot suggestion the wtf
      return { error: "Human not found" as const } as const;
    }
  }
});

const fetchMeResponseValidator = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string(),
  verified: z.boolean(),
  x: z.nullable(z.string()),
  y: z.nullable(z.string()),
});

type FetchMeResponse = z.infer<typeof fetchMeResponseValidator>;

async function fetchMe(human_id: string): Promise<FetchMeResponse> {
  const r = await defaultServerChain("query")({
    leaveamessage_Human_by_pk: [
      { id: human_id },
      { name: true, id: true, email: true, verified: true, x: true, y: true },
    ],
  });
  if (!r.leaveamessage_Human_by_pk) {
    throw "Could not find human";
  }
  return fetchMeResponseValidator.parse(r.leaveamessage_Human_by_pk);
}
