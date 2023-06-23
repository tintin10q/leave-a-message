import type { NotAuthenticatedReason } from "./middleware/auth";
import type { IncomingMessage, H3Event } from "h3";

// This adds the typed context from the auth middleware to the event

declare module "h3" {
  interface H3Event<Valid extends false| true> extends H3Event {
    context: {
      [key: string]: any;
      authenticated: Valid;
      notauthenticatedreason: Valid extends true
        ? undefined
        : NotAuthenticatedReason;
    };
    human_id: Valid extends true ? string : undefined;
  }
}
