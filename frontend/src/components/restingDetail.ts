import { VISITOR_DAILY_CALLS } from "@/agent/limits";
import type { RestingReason } from "@/agent/protocol";

/** Why the AI is not answering, in words a visitor can act on. */
export const RESTING_DETAIL: Record<RestingReason, string> = {
  "not-configured": "The AI has not been set up on this deployment yet.",
  "visitor-limit": `You have used your ${VISITOR_DAILY_CALLS} AI calls for today. They come back at midnight UTC.`,
  "daily-cap":
    "Today's allowance of AI calls has been used by visitors. It comes back at midnight UTC.",
  unavailable: "The AI service did not answer just now. Try again in a minute.",
};
