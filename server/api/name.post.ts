import username_blacklist from "~/server/utils/username_blacklist";
import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
const BadWordsFilter = (await import("bad-words")).default;

const namefilter = new BadWordsFilter();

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
  if (!(typeof body === "object")) {
    event.node.res.statusCode = 400;
    return "Invalid body";
  }
  if (!("name" in body)) {
    event.node.res.statusCode = 400;
    return { message: 'Name missing in body like: {"name":"...."}' };
  }

  const name = body.name;

  if (name.length > 22) {
    event.node.res.statusCode = 422;
    return { message: "Name cannot be longer than 22 characters" };
  }

  if (name.includes("\n")) {
    event.node.res.statusCode = 422;
    return { message: "Name cannot contain newlines" };
  }
  if (/[	                　]+/.test(name)) {
    event.node.res.statusCode = 422;
    return { message: "Invalid name" };
  }

  if (username_blacklist.has(name)) {
    event.node.res.statusCode = 422;
    return { message: "Invalid name" };
  }
  if (namefilter.isProfane(name)) {
    event.node.res.statusCode = 422;
    return { message: "Invalid name" };
  }

  await defaultServerChain("mutation")({
    update_leaveamessage_Human_by_pk: [
      { pk_columns: { id: human_id }, _set: { name } },
      { __typename: true },
    ],
  });

  // set code to 201

  return { message: "Name has been updated" };
});
