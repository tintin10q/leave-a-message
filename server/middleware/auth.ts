import { JWTVerifyResult } from "jose";
import * as jose from "jose";
import { alg, publickey } from "~/server/utils/ourSecrets.server";
import { z } from "zod";

export type NotAuthenticatedReason = "Invalid Token" | "Token Expired";

export default defineEventHandler(async (event) => {
  // return;
  if (event.node.req.url?.startsWith("/api/")) {
    console.log("Checking cookie");
    event.context.authenticated = false;
    //
    const cookies = parseCookies(event);
    if ("token" in cookies) {
      const token = cookies.token;
      let verify_result: JWTVerifyResult | undefined = undefined;
      try {
        verify_result = await jose.jwtVerify(token, publickey, {
          algorithms: [alg],
          issuer: "leaveamessage.app",
          maxTokenAge: "1 year",
        });
        const human_id = z.string().uuid().parse(verify_result.payload.aud);
        event.context.human_id = human_id;
        event.context.authenticated = true;
        console.log("Authenticated as", human_id);
      } catch (e) {
        console.log("invalid", e);
        event.context.notauthenticatedreason = "Invalid Token";
      }
      console.log("verify_result", verify_result);
    } else {
      event.context.notauthenticatedreason = "No token cookie";
    }
  }
});
