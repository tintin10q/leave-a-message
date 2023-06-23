import username_denylist from "~/server/utils/username_denylist";
import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
const BadWordsFilter = (await import("bad-words")).default;

const namefilter = new BadWordsFilter();

const valid_chars = /[A-Za-z0-9_-]+/;

export default defineEventHandler(async (event) => {
  console.log("Authenticated as", event.context.human_id);
  if (!event.context.authenticated) {
    event.node.res.statusCode = 401;
    return { error: event.context.notauthenticatedreason };
  }
  const human_id = event.context.human_id;
  const body = await readBody(event);
  if (!body) {
    event.node.res.statusCode = 400;
    return { error: "No body" } as const;
  }
  if (!(typeof body === "object")) {
    event.node.res.statusCode = 400;
    return { error: "Invalid body" } as const;
  }
  if (!("name" in body)) {
    event.node.res.statusCode = 400;
    return { message: "Name missing in json body" } as const;
  }

  const name = body.name;

  if (name.length > 22) {
    event.node.res.statusCode = 400;
    return { error: "Name cannot be longer than 22 characters" } as const;
  }

  if (name.includes("\n")) {
    event.node.res.statusCode = 400;
    return { error: "Name cannot contain newlines" } as const;
  }

  if (!valid_chars.test(name)) { // allow listing
    event.node.res.statusCode = 400;
    return { error: "Invalid Character(s)" } as const;
  }


  if (/[	                　]+/.test(name)) {
    event.node.res.statusCode = 400;
    return { error: "Invalid name" } as const;
  }

  if (username_denylist.has(name)) {
    event.node.res.statusCode = 422;
    return { error: "Invalid name" } as const;
  }
  if (namefilter.isProfane(name)) {
    event.node.res.statusCode = 422;
    return { error: "Invalid name" } as const;
  }

  await defaultServerChain("mutation")({
    update_leaveamessage_Human_by_pk: [
      { pk_columns: { id: human_id }, _set: { name } },
      { __typename: true },
    ],
  });

  // set code to 201

  return { message: "Name has been updated" } as const;
});
