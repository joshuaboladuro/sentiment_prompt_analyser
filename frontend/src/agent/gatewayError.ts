import type { Model } from "./models";

/** The gateway answered, but with a refusal instead of a reply. */
export class GatewayError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** What to tell the visitor when one model is refused but the others may still work. */
export function refusalMessage(error: unknown, { name }: Model): string | null {
  if (!(error instanceof GatewayError)) return null;
  if (error.status === 429) {
    return `${name} only takes a few requests a minute and has had its share. Try again in a minute, or pick another model.`;
  }
  if (error.status === 403 || error.status === 404) {
    return `${name} is not available here at the moment. Pick another model.`;
  }
  return null;
}
