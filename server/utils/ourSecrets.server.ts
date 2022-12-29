import * as jose from "jose";

export const hasura_admin_secret =
  "16luNOyUDRDyQdECGtP1F7bBcfOIyB6QTYGJhbsNY7lHznj9z5BFAP9PObjLC0k7";
export const tokensecret =
  "fV7TnFsIdBR96r8Lh1ejhmLANN9SOyM08Y+fu3vX9jPHYmT7IP0RvCHlIUP29n6pVYc3T9tJWnOY\n" +
  "YszzluXKa9ZYXj1k2nSdaDfTGuxU/GIx/P4SMPzljJxNfg9sdhCiBKOaMbhieJhID1t/8mems6g4\n" +
  "6+bme9j0XCjXhVWVxcg=";

export const alg = "EdDSA" as const;
export const publickey = await jose.importSPKI(
  `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA2B5OP38/BffdaTblKAoVVV/U2NxMJLzUoRLI73mkvjM=
-----END PUBLIC KEY-----
`,
  alg
);
