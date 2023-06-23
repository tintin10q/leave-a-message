import {defineEventHandler} from "h3";
import {z} from "zod";
import {defaultServerChain} from "~/server/utils/defaultServerChain.server";

export default defineEventHandler(async (event) => {
    if (!event.context.authenticated) {
        event.node.res.statusCode = 401;
        return {error: event.context.notauthenticatedreason};
    }

    const human_id = event.context.human_id;

    const query = getQuery(event);
    if (!("id" in query)) {
        event.node.res.statusCode = 400;
        return {error: "No id query parameter"} as const;
    }

    const message_id_parse = z
        .object({id: z.string().uuid()})
        .transform(({id}) => id)
        .safeParse(query);

    if (!message_id_parse.success) {
        event.node.res.statusCode = 400;
        return {error: "Id query parameter is not uuid"} as const;
    }

    const message_id = message_id_parse.data;

    const {leaveamessage_Message_by_pk} = await defaultServerChain("query")({
        leaveamessage_Message_by_pk: [{id: message_id}, {author_id: true}],
    });

    event.node.res.statusCode = 404;
    if (leaveamessage_Message_by_pk === null)
        return {error: "Could not delete this message"} as const;

    try {
        const {author_id} = z
            .object({author_id: z.string()})
            .parse(leaveamessage_Message_by_pk);
        if (author_id !== human_id) {
            event.node.res.statusCode = 404;
            return {error: "Could not delete this message"} as const;
        }

        await defaultServerChain("mutation")({
            delete_leaveamessage_Message_by_pk: [
                {id: message_id},
                {__typename: true},
            ],
        });
        event.node.res.statusCode = 200;
        return {message: "Message deleted"} as const;
    } catch (error) {
        event.node.res.statusCode = 404;
        return {error: "Could not delete this message"} as const;
    }
});
