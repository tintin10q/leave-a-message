import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
import { z } from "zod";
const KeyValidator = z.object({
  // crv: z.literal("P-384"),
  // ext: z.literal(true),
  // key_ops: z.array(z.literal("deriveKey")),
  // kty: z.literal("EC"),
  x: z.string(), // do length
  y: z.string(),
});
export default defineEventHandler(async (event) => {
  console.log("Authenticated as", event.context.human_id);
  if (!event.context.authenticated) {
    event.node.res.statusCode = 401;
    return { message: event.context.notauthenticatedreason };
  }
  const human_id = event.context.human_id;

  const query = getQuery(event);

  if (!("id" in query || "email" in query)) {
    event.node.res.statusCode = 400;
    // todo make names unique
    return { message: "No name or email in query" } as const;
  }
  // id takes priority over email, email takes priority over name
  if ("id" in query) {
    const r = await defaultServerChain("query")({
      leaveamessage_Human_by_pk: [{ id: human_id }, { x: true, y: true }],
    });
    if (!r.leaveamessage_Human_by_pk) {
      event.node.res.statusCode = 404;
      return { message: "No human with this id" } as const;
    }
    const { x, y } = r.leaveamessage_Human_by_pk;
    if (x && y) {
      return { x, y };
    } else {
      event.node.res.statusCode = 404;
      return { message: "This human has not yet uploaded public keys!" } as const;
    }
  }

  if ("email" in query) {
    try {
      const email = z.string().email().parse(query.email);
      const r = await defaultServerChain("query")({
        leaveamessage_Human: [
          { where: { email: { _eq: email } } },
          { x: true, y: true },
        ],
      });
      if (r.leaveamessage_Human.length === 0) {
        event.node.res.statusCode = 404;
        return { error: "No human with that email" } as const;
      }
      const { x, y } = r.leaveamessage_Human[0];
      if (x && y) {
        return { x, y } as const;
      } else {
        event.node.res.statusCode = 404;
        return { error: "This human has not yet uploaded public keys!" } as const;
      }
    } catch (e) {
      event.node.res.statusCode = 400;
      return { error: "Invalid email" } as const;
    }
  }

  // set code to 201
});
