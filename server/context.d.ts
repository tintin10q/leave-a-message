import type { NotAuthenticatedReason } from "./middleware/auth";
import type { IncomingMessage, H3Event } from "h3";

// This adds the typed context from the auth middleware to the event

declare module "h3" {
  interface H3Event extends H3Event {
    context: {
      [key: string]: any; // or 'unknown' 🤔?
      authenticated: boolean;
      notauthenticatedreason: NotAuthenticatedReason;
    };
  }
}
