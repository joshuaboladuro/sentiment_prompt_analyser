/** Where model requests go, and the key they are signed with. */
export interface Provider {
  url: string;
  key: string;
  /** Whether it takes a reasoning setting. Other providers can refuse a field they do not know. */
  takesReasoning: boolean;
}

const HOSTED_URL = "https://ai-gateway.vercel.sh/v1";

/** Servers on your own machine take any key. */
const NO_KEY = "none";

/**
 * MODEL_API_URL can name any provider that speaks the chat completions format.
 * Without it the app uses its host's gateway, which can sign in with the token
 * the host adds to each request. That token is never sent to another provider.
 */
export function readProvider(headers: Headers): Provider | null {
  const url = process.env.MODEL_API_URL?.replace(/\/+$/, "");
  const key = process.env.MODEL_API_KEY;
  if (url) return { url, key: key || NO_KEY, takesReasoning: false };

  const hostedKey = key || headers.get("x-vercel-oidc-token");
  return hostedKey ? { url: HOSTED_URL, key: hostedKey, takesReasoning: true } : null;
}
