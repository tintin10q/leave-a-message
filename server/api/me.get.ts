import { defaultServerChain } from "~/server/utils/defaultServerChain.server";

export default defineEventHandler(async (event) => {
  if (!event.context.authenticated) {
    event.node.res.statusCode = 401;
    return { message: event.context.notauthenticatedreason };
  }
  const human_id = event.context.human_id;
  return fetchMe(human_id);
});

async function fetchMe(human_id: string) {
  const r = await defaultServerChain("query")({
    leaveamessage_Human_by_pk: [
      { id: human_id },
      { name: true, id: true, email: true, verified: true, x: true, y: true },
    ],
  });
  return r.leaveamessage_Human_by_pk;
}
