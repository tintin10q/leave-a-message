import { Chain } from "~/zeus";

import { hasura_admin_secret } from "./ourSecrets.server";

export const defaultServerChain = Chain(
  "https://wevybe.hasura.app/v1/graphql",
  {
    headers: { "x-hasura-admin-secret": hasura_admin_secret },
  }
);
