
export const make_error_json_response = (text: string) => ({ error: text });

export const make_json_response = async (text: string, extra: Record<string, JsonOk> = {}) => ({ message: text, ...extra });

type JsonOk = string | number | null | boolean