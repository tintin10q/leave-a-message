import { defineEventHandler, readBody } from "h3";
import {
  make_error_json_response,
  make_json_response,
} from "~/server/utils/response";
import { z } from "zod";
import * as jose from "jose";
import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
import { JWTVerifyResult } from "jose";

const inputvalidator = z.object({
  text: z.string(),
  location: z.object({
    lati: z.number(),
    long: z.number(),
  }),
});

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
  const cookies = parseCookies(event);
  if (!("token" in cookies)) {
    event.node.res.statusCode = 400;
    return "No token cookie";
  }

  const token = cookies.token;
  let verify_result: JWTVerifyResult;
  try {
    verify_result = await jose.jwtVerify(token, publickey, {
      algorithms: [alg],
      issuer: "leaveamessage.app",
    });
  } catch (e) {
    console.error(e);
    event.node.res.statusCode = 401;
    return "Invalid token";
  }

  const jwt_payload: JWTTokenPayload = tokenParser.parse(verify_result.payload);
  const human_id = jwt_payload.aud;

  const body = await readBody(event);
  if (!(typeof body === "object")) {
    event.node.res.statusCode = 400;
    return make_error_json_response("Could not parse body as json");
  }

  if (!("text" in body)) {
    event.node.res.statusCode = 400;
    return make_error_json_response(
      "Required text parameter missing from request body"
    );
  }
  if (!("location" in body)) {
    event.node.res.statusCode = 400;
    return make_error_json_response(
      "Required location parameter missing from request body"
    );
  }
  if (!("lati" in body.location)) {
    event.node.res.statusCode = 400;
    return make_error_json_response(
      "Required lati parameter missing from request body.location"
    );
  }
  if (!("long" in body.location)) {
    event.node.res.statusCode = 400;
    return make_error_json_response(
      "Required long parameter missing from request body.location"
    );
  }

  // its encrypted if we have BOTH iv and receiver_id
  if ("receiver_id" in body && !("iv" in body)) {
    event.node.res.statusCode = 400;
    return make_error_json_response("Reciever id was provided without an iv");
  }
  if (!("receiver_id" in body) && "iv" in body) {
    event.node.res.statusCode = 400;
    return make_error_json_response(
      "IV parameter was provided wihout reciever_id"
    );
  }

  console.log(body);

  const message = inputvalidator.parse(body);

  const r = await defaultServerChain("mutation")({
    insert_leaveamessage_Message_one: [
      {
        object: {
          author_id: human_id,
          location: JSON.stringify({
            type: "POINT",
            coordinates: [body.location.lati, body.location.long],
          }),
          text: body.text,
          iv: body.iv,
          receiver_id: body.receiver_id,
        },
      },
      {
        id: true,
      },
    ],
  });

  // save in postgres, return primary key
  // is location a thing in sqlite?
  // We have save location functions
  try {
    const response = z
      .object({ id: z.string().uuid() })
      .parse(r.insert_leaveamessage_Message_one);
    return { message: "Message saved!", id: response.id };
  } catch (e) {
    event.node.res.statusCode = 500;
    return { message: "Could not save message" };
  }
});
