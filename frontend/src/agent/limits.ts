/** The cheapest current Claude model. The small browser models do the measuring. */
export const MODEL = "claude-haiku-5-5";
export const MAX_OUTPUT_TOKENS = 600;

export const MAX_MESSAGES = 12;
export const MAX_BLOCKS_PER_MESSAGE = 8;
export const MAX_TEXT_LENGTH = 2000;
/** Model turns in one run. Each turn but the last adds two messages, so six fit in a conversation. */
export const MAX_STEPS = 6;

export const VISITOR_DAILY_CALLS = 30;
export const DAILY_CALLS = 300;
