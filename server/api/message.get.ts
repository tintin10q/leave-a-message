/**
 * This is an endpoint which can be used to fetch messages
 */

import {defineEventHandler, readBody} from "h3";
import {
    make_error_json_response,
    make_json_response,
} from "~/server/utils/response";
import {z} from "zod";
import * as jose from "jose";
import {defaultServerChain} from "~/server/utils/defaultServerChain.server";
import {JWTVerifyResult} from "jose";
import {utcsec} from "~/utils/time";

const alg = "EdDSA" as const;
const publickey = await jose.importSPKI(
    `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA2B5OP38/BffdaTblKAoVVV/U2NxMJLzUoRLI73mkvjM=
-----END PUBLIC KEY-----
`,
    alg
);

const messageValidator = z.object({
    id: z.string().uuid(),
    text: z.string().min(1).max(1000),
    location: z.object({
        type: z.literal("Point"),
        coordinates: z.array(z.number().min(-200).max(200)),
    }),
    iv: z.nullable(z.string()),
    created_at: z.number().int(),
    receiver_id: z.string().nullable().default(null),
    Human: z.object({
        name: z.string(),
        id: z.string(),
        x: z.nullable(z.string()),
        y: z.nullable(z.string()),
    }),
});

const MessagesValidator = z.array(messageValidator);
type Message = z.infer<typeof messageValidator>;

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
        return {error: event.context.notauthenticatedreason};
    }

    event.context.notauthenticatedreason
    // verify that this human id is real?

    const query = getQuery(event);

    if (!("latitude" in query)) {
        event.node.res.statusCode = 400;
        return {error: "No latitude query parameter"} as const;
    }

    if (!("longitude" in query)) {
        event.node.res.statusCode = 400;
        return {error: "No longitude query parameter"} as const;
    }

    const latitude = Number(query.latitude);
    const longitude = Number(query.longitude);

    const messages = await getMessages(
        latitude,
        longitude,
        event.context.human_id,
    );

    // save in postgres, return primary key
    // is location a thing in sqlite?
    // We have save location functions

    return messages;
});

/**
 * Gets the messages in an area which a certain human can view
 * @param latitude
 * @param longitude
 * @param human_id
 */
async function getMessages(
    latitude: number,
    longitude: number,
    human_id: string,
): Promise<Message[]> {
    console.dir({
        distance: 0.1,
        from: {type: "Point", coordinates: [latitude, longitude]},
        use_spheroid: true,
    });
    const r = await defaultServerChain("query")({
        leaveamessage_Message: [
            {
                limit: 20,
                where: {
                    Human: {verified: {_eq: true}},
                    _or: [
                        {
                            receiver_id: {_is_null: true},
                            _or: [
                                {expires_at: {_gt: utcsec()}},
                                {expires_at: {_is_null: true}},
                            ],
                        },
                        {
                            receiver_id: {_eq: human_id},
                            Human: {x: {_is_null: false}, y: {_is_null: false}},
                            _or: [
                                {expires_at: {_gt: utcsec()}},
                                {expires_at: {_is_null: true}},
                            ],
                            // We need to check that the human is verified?
                            // todo also only returning the encrypted messages where there is a key is not a good idea because you might have the key on the client
                        },
                        {
                            author_id: {_eq:human_id},
                            Human: {x: {_is_null: false}, y: {_is_null: false}},
                            _or: [
                                {expires_at: {_gt: utcsec()}},
                                {expires_at: {_is_null: true}},
                            ],
                            // We need to check that the human is verified?
                            // todo also only returning the encrypted messages where there is a key is not a good idea because you might have the key on the client
                        },
                    ],
                    location: {
                        _st_d_within: {
                            distance: 30,
                            from: JSON.stringify({
                                type: "Point",
                                coordinates: [Number(latitude), Number(longitude)],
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
                receiver_id: true,
                iv: true,
                Human: {
                    id: true,
                    name: true,
                    x: true,
                    y: true,
                },
            },
        ],
    });
    return MessagesValidator.parse(r.leaveamessage_Message);
}
