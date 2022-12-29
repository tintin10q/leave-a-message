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
  const body = await readBody(event);
  if (!body) {
    event.node.res.statusCode = 400;
    return { message: "No body" };
  }

  try {
    const { x, y } = KeyValidator.parse(body);
    // todo verify key further. is it actually on the curve? That representation he talked about
    await defaultServerChain("mutation")({
      update_leaveamessage_Human_by_pk: [
        { pk_columns: { id: human_id }, _set: { x, y } },
        { __typename: true },
      ],
    });
    return { message: "Key has been updated" };
  } catch (e) {
    event.node.res.statusCode = 400;
    return { message: "Invalid key, we need the x and y on a point of P-384" };
  }

  // set code to 201
});
