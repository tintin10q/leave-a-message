import { JWTVerifyResult } from "jose";
import * as jose from "jose";
import { alg, publickey } from "~/server/utils/ourSecrets.server";
import { z } from "zod";

const uuidVerifier = z.string().uuid();

export default defineEventHandler(async (event) => {
  // return;
  if (event.node.req.url?.startsWith("/api/")) {
    console.log("hi");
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
        });
        const human_id = uuidVerifier.parse(verify_result.payload.aud);
        event.context.human_id = human_id;
        event.context.authenticated = true;
        console.log("Authenticated as", human_id);
      } catch (e) {
        console.log("invalid");
        event.context.notauthenticatedreason = "Invalid token";
      }
      console.log("verify_result", verify_result);
    } else {
      event.context.notauthenticatedreason = "No token cookie";
    }
  }
});
