// enter email, we send a link to the email address with a token in the link

// when the user clicks the link, we check the token and if it’s valid, we log the user by setting the cookie

// if the user is already logged in, we redirect to the home page

import { z } from "zod";

const emailParser = z.string().email();
import { tokensecret } from "~/server/utils/ourSecrets.server";
import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
import pkg from "js-sha3";
const { keccak256 } = pkg;
import { sendAuthEmail } from "~/server/utils/email";

import {
  leaveamessage_Human_constraint,
  leaveamessage_Human_update_column,
} from "@/zeus";
import { utcms } from "~/utils/time";

const generateName = await import("meaningful-string");

export default defineEventHandler(async (event) => {
  const query = getQuery(event);

  if (!query.email) {
    event.node.res.statusCode = 400;
    return { error: "Email query parameter missing" } as const;
  }

  let host = event.node.req.headers.host;
  console.log(host);
  if (!host) {
    event.node.res.statusCode = 400;
    return { error: "No url" } as const;
  }

  if (!host.startsWith("http://") || !host.startsWith("https://")) {
    host = "https://" + host;
  }

  let email: string;
  try {
    email = emailParser.parse(query.email);
  } catch (e) {
    event.node.res.statusCode = 400;
    return { error: "Invalid email" } as const;
  }

  const token = keccak256(`${email}@@${utcms()}@:${tokensecret}`);
  await defaultServerChain("mutation")({
    insert_leaveamessage_Human_one: [
      {
        object: {
          email,
          AuthLinks: { data: [{ secret: token }] },
          name: generateName.meaningful(),
        },
        on_conflict: {
          constraint: leaveamessage_Human_constraint.Human_email_key,
          update_columns: [leaveamessage_Human_update_column.email],
        },
      },
      {
        verified: true,
      },
    ],
  });

  const token_url = new URL(host);
  token_url.protocol = "http";
  token_url.pathname = "/api/verify";
  console.log(token_url.toString());
  token_url.searchParams.append("token", token);
  console.log(token_url.toString());

  try {
    await sendAuthEmail(email, token_url);
    event.node.res.statusCode = 201;
    return { message: "Email send successfully" } as const;
  } catch (error) {
    event.node.res.statusCode = 500;
    console.log(error);
    return { error: "Email send failed" } as const;
  }
});
