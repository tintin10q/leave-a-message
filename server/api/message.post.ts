import {defineEventHandler, readBody} from "h3";
import {z} from "zod";
import * as jose from "jose";
import {defaultServerChain} from "~/server/utils/defaultServerChain.server";

import {utcsec} from "~/utils/time";
import {sendMessageNotificationEmail} from "~/server/utils/email";

const inputvalidator = z.object({
    text: z.string(),
    coords: z.object({
        latitude: z.number(),
        longitude: z.number(),
    }),
});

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

    const human_id = event.context.human_id;

    const body = await readBody(event);
    if (!(typeof body === "object")) {
        event.node.res.statusCode = 400;
        return {error: "Could not parse body as json"} as const;
    }

    if (!("text" in body)) {
        event.node.res.statusCode = 400;
        return {
            error: "Required text parameter missing from request body",
        } as const;
    }
    if (!("coords" in body)) {
        event.node.res.statusCode = 400;
        return {
            error: "Required coords parameter missing from request body" as const,
        } as const;
    }
    if (typeof body.coords !== "object" || body.coords === null || !body.coords) {
        event.node.res.statusCode = 400;
        return {
            error: "Required coords parameter is not object" as const,
        } as const;
    }
    if (!("latitude" in body.coords)) {
        event.node.res.statusCode = 400;
        return {
            error: "Required latitude parameter missing from request body.coords",
        } as const;
    }
    if (!("longitude" in body.coords)) {
        event.node.res.statusCode = 400;
        return {
            error: "Required longitude parameter missing from request body.coords",
        } as const;
    }

    // its encrypted if we have BOTH iv and receiver_id
    if ("receiver_id" in body && !("iv" in body)) {
        event.node.res.statusCode = 400;
        return {error: "Receiver id was provided without an iv"} as const;
    }
    if (!("receiver_id" in body) && "iv" in body) {
        event.node.res.statusCode = 400;
        return {error: "IV parameter was provided without receiver_id"} as const;
    }

    if ("expires_at" in body) {
        if (typeof body.expires_at !== "number") {
            event.node.res.statusCode = 400;
            return {
                error: "expires_at parameter was provided but not as number",
            } as const;
        }
        if (body.expires_at < utcsec()) {
            event.node.res.statusCode = 422;
            return {
                error: "You can not send messages in the past" as const,
            };
        }
    }

    const message = inputvalidator.parse(body);

    // send email to the person

    const r = await defaultServerChain("mutation")({
        insert_leaveamessage_Message_one: [
            {
                object: {
                    author_id: human_id,
                    location: JSON.stringify({
                        type: "POINT",
                        coordinates: [message.coords.latitude, message.coords.longitude],
                    }),
                    text: message.text,
                    iv: body.iv,
                    receiver_id: body.receiver_id,
                    expires_at: body.expires_at,
                    encrypted: Boolean(body.iv)
                },
            },
            {
                id: true,
                Human: {
                    name: true,
                },
                Receiver: {email: true},
            },
        ],
    });

    // save in postgres, return primary key
    // is location a thing in sqlite?
    // We have save location functions
    try {

        console.log("insert reset ", r.insert_leaveamessage_Message_one)

        const {
            id,
            Human: {name},
            Receiver,
        } = z
            .object({
                id: z.string().uuid(),
                Receiver: z.object({email: z.string()}).nullable(),
                Human: z.object({name: z.string()})
            })
            .parse(r.insert_leaveamessage_Message_one);

        if (Receiver?.email)
            sendMessageNotificationEmail({
                latitude: message.coords.latitude,
                longitude: message.coords.longitude,
                author_name: name,
                email: Receiver.email,
            }).then(() => {
                console.log("Send message notification email!");
            });

        return {message: "Message saved!" as const, id} as const;
    } catch (e) {
        event.node.res.statusCode = 500;
        console.error(e)
        return {error: "Could not save message" as const} as const;
    }
});
