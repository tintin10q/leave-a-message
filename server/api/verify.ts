import { setCookie, sendRedirect } from "h3";
import { defaultServerChain } from "~/server/utils/defaultServerChain.server";
import { z } from "zod";
import * as jose from "jose";
import { utcsec } from "~/utils/time";

const authParser = z.object({
  human_id: z.string().uuid(),
  created_at: z.number().positive(),
});

type AuthResponse = z.infer<typeof authParser>;
const alg = "EdDSA" as const;

export default defineEventHandler(async (event) => {
  let host = event.node.req.headers.host;
  console.log(host);
  if (!host) {
    event.node.res.statusCode = 400;
    return {error:"No url"} as const;
  }

  if (!host.startsWith("http://") || !host.startsWith("https://")) {
    host = "http://" + host;
  }

  const query = getQuery(event);
  if (!query.token) {
    event.node.res.statusCode = 400;
    return {error:"Token query parameter missing"} as const;
  }

  let token: string;
  try {
    token = z.string().parse(query.token);
  } catch {
    event.node.res.statusCode = 400;
    return {error:"Token query parameter invalid"} as const;
  }

  let value = await defaultServerChain("query")({
    leaveamessage_AuthLinks_by_pk: [
      { secret: token },
      { human_id: true, created_at: true },
    ],
  });

  if (!value.leaveamessage_AuthLinks_by_pk) {
    event.node.res.statusCode = 403;
    return {error:"Token not found"} as const ;
  }

  let r: AuthResponse;
  try {
    r = authParser.parse(value.leaveamessage_AuthLinks_by_pk);
  } catch {
    event.node.res.statusCode = 500;
    return {error: "Could not parse response from the database"} as const;
  }

  console.log("parsed response");
  await deleteToken(token, r.human_id);

  if (r.created_at < utcsec() - 60 * 10) {
    event.node.res.statusCode = 403;
    return {error:"Token expired"} as const;
  }

  // if we got here we got a valid authentic token for human id
  const secretKey = await jose.importPKCS8(
    `-----BEGIN PRIVATE KEY-----
MC4CAQAwBQYDK2VwBCIEIOfSKOUge2cwgStvGHaNy24qwn5PxpGhGSkHwK0XLSCM
-----END PRIVATE KEY-----
`,
    alg
  );

  const jwt = await new jose.SignJWT({})
    .setProtectedHeader({ alg })
    .setIssuedAt()
    .setExpirationTime("6h")
    .setIssuer("leaveamessage.app")
    .setAudience(r.human_id)
    .sign(secretKey);

  setCookie(event, "token", jwt, {
    sameSite: "strict",
    httpOnly: true,
    secure: true,
  });

  setCookie(event, "has-token", "true");

  const redirect_url = new URL(host);
  redirect_url.searchParams.append("token", jwt);

  await verifyHuman(r.human_id);

  return sendRedirect(event, redirect_url.toString());
});

/*
 * Delete the token from the database
 * and verify the human with the human id
 */
function deleteToken(secret: string, human_id: string) {
  return defaultServerChain("mutation")({
    update_leaveamessage_Human_by_pk: [
      { pk_columns: { id: human_id }, _set: { verified: true } },
      {
        verified: true,
      },
    ],
    delete_leaveamessage_AuthLinks_by_pk: [
      { secret: secret },
      { __typename: true },
    ],
  });
}

function verifyHuman(human_id: string) {
  return defaultServerChain("mutation")({
    update_leaveamessage_Human_by_pk: [
      { pk_columns: { id: human_id }, _set: { verified: true } },
      {
        __typename: true,
      },
    ],
  });
}
