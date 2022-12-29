import { Chain, fetchOptions } from "@/zeus/index";
import { graphql_uri_https, admin_secret } from "@/config/wevybe";
import { useAuth } from "@/stores/auth";
// this is for the client

/**
 * @param {fetchOptions} options - include fetch options
 *
 * If you pass other headers then you have to pass the admin secret again if you want to have it
 */
export function useDefaultChain(options?: fetchOptions) {
  if (admin_secret) {
    const headers = { "x-hasura-admin-secret": admin_secret };
    try {
      if (useAuth[Symbol.hasInstance]) {
        const auth = useAuth();
        if (auth.jwt) {
          headers["x-hasura-humantoken"] = auth.jwt;
        }
      }
    } catch (e) {
      console.log(
        "Tried to add human token but coudn't before using chain make sure to await isHydrated(useAuth())"
      );
    }

    return Chain(graphql_uri_https, {
      headers,
    });
  } else {
    const auth = useAuth();
    const headers = { "x-hasura-humantoken": auth.jwt };
    return Chain(graphql_uri_https, { headers });
  }
}

