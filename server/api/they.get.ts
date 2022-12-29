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

  if (!("id" in query)) {
    event.node.res.statusCode = 400;
    // todo make names unique
    return { message: "No id or email in query" };
  }
  const r = await defaultServerChain("query")({
    leaveamessage_Human_by_pk: [{ id: query.id }, { email: true, name: true }],
  });
  if (!r.leaveamessage_Human_by_pk) {
    event.node.res.statusCode = 404;
    return { message: "No human with this id" };
  }
  const { name, email } = r.leaveamessage_Human_by_pk;
  return { name, email };

  // set code to 201
});
