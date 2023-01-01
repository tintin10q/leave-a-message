import { defineEventHandler, readBody } from "h3";
import {
  make_error_json_response,
  make_json_response,
} from "~/server/utils/response";
import { z } from "zod";
import * as jose from "jose";
import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
import { JWTVerifyResult } from "jose";

const alg = "EdDSA" as const;
const publickey = await jose.importSPKI(
  `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA2B5OP38/BffdaTblKAoVVV/U2NxMJLzUoRLI73mkvjM=
-----END PUBLIC KEY-----
`,
  alg
);

const tokenParser = z.object({
  iat: z.number(),
  exp: z.number(),
  iss: z.literal("leaveamessage.app"),
  aud: z.string().uuid(),
});

type JWTTokenPayload = z.infer<typeof tokenParser>;

export default defineEventHandler(async (event) => {
  if (!event.context.authenticated) {
    event.node.res.statusCode = 401;
    return { message: event.context.notauthenticatedreason };
  }

  // verify that this human id is real?

  const query = getQuery(event);

  if (!("lati" in query)) {
    event.node.res.statusCode = 400;
    return "No lati query parameter";
  }
  if (!("long" in query)) {
    event.node.res.statusCode = 400;
    return "No long query parameter";
  }

  const lati = Number(query.lati);
  const long = Number(query.long);

  const messages = await getMessages(lati, long);

  // save in postgres, return primary key
  // is location a thing in sqlite?
  // We have save location functions

  return messages;
});

async function getMessages(lati: number, long: number) {
  console.dir({
    distance: 0.1,
    from: { type: "Point", coordinates: [lati, long] },
    use_spheroid: true,
  });
  const r = await defaultServerChain("query")({
    leaveamessage_Message: [
      {
        limit: 20,
        where: {
          location: {
            _st_d_within: {
              distance: 30,
              from: JSON.stringify({
                type: "Point",
                coordinates: [lati, long],
              }),
              use_spheroid: true,
            },
          },
        },
      },
      {
        id: true,
        text: true,
        location: true,
        created_at: true,
        Human: {
          id: true,
          name: true,
          verified: true,
        },
      },
    ],
  });
  return r.leaveamessage_Message;
}
