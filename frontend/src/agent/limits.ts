/** Room for a short answer after the brief reasoning some of the models do first. */
export const MAX_OUTPUT_TOKENS = 900;

export const MAX_MESSAGES = 12;
export const MAX_BLOCKS_PER_MESSAGE = 8;
export const MAX_TEXT_LENGTH = 2000;
/** A comparison sends two whole texts in one block. The output cap keeps a model from writing more. */
export const MAX_TOOL_INPUT_LENGTH = 5000;
/** Model turns in one run. Each turn but the last adds two messages, so six fit in a conversation. */
export const MAX_STEPS = 6;

/** Characters in a whole conversation, so the longest possible request still costs very little. */
export const MAX_REQUEST_LENGTH = 40_000;

export const VISITOR_DAILY_CALLS = 30;
export const DAILY_CALLS = 300;
