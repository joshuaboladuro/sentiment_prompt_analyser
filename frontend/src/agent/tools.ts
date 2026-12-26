/** A tool the model may ask for. The browser runs it and sends back the result. */
export interface ToolDefinition {
  name: string;
  description: string;
  input_schema: {
    type: "object";
    properties: Record<string, { type: "string"; description: string }>;
    required: string[];
  };
}

function textTool(name: string, description: string): ToolDefinition {
  return {
    name,
    description,
    input_schema: {
      type: "object",
      properties: { text: { type: "string", description: "The text to analyse." } },
      required: ["text"],
    },
  };
}

export const TOOLS: ToolDefinition[] = [
  textTool("classify", "Score a text as positive, neutral and negative. The three shares total 1."),
  {
    name: "compare",
    description:
      "Score an original text and a rewrite of it side by side. Answers with the three shares of each, what changed, how close the two are in meaning and whether they still make the same point.",
    input_schema: {
      type: "object",
      properties: {
        before: { type: "string", description: "The original text." },
        after: { type: "string", description: "The rewritten text." },
      },
      required: ["before", "after"],
    },
  },
  textTool("emotions", "Score a text against 28 emotions, each from 0 to 1 on its own."),
  textTool("labels", "Read the intent, topic and tone of a text as shares of fixed label groups."),
  textTool("sentences", "Split a text into sentences and score the sentiment of each one."),
  textTool(
    "word_impact",
    "Measure how much each word of a text moves its sentiment, in points towards positive or negative.",
  ),
  {
    name: "search",
    description:
      "Find the messages the visitor loaded that are closest in meaning to a query. Also counts how many are close and how those ones split by sentiment.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "What to look for." } },
      required: ["query"],
    },
  },
  {
    name: "totals",
    description:
      "Count how all the messages the visitor loaded read. Answers with how many are positive, neutral and negative, the most common emotions, the strongest messages, and a split by date and by each group, such as team or product, when the file had them.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "themes",
    description:
      "Group the messages the visitor loaded into themes by meaning. Answers with the size, typical message and sentiment split of each theme.",
    input_schema: { type: "object", properties: {}, required: [] },
  },
  {
    name: "library",
    description:
      "Find the passages that best match a query, by meaning and by words, in the visitor's library, which holds the reviews, notes and documents they added in the Model lab tab.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "What to look for." } },
      required: ["query"],
    },
  },
  {
    name: "recall",
    description:
      "Find answers the visitor chose to keep on an earlier visit, by the meaning of the question they asked then.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "What to remember." } },
      required: ["query"],
    },
  },
];

export const SYSTEM_PROMPT = [
  "You are the assistant inside Sentiment Prompt Analyser, a demo that analyses text with small models running in the visitor's browser.",
  "Help with analysing, explaining, rewriting and summarising text the visitor gives you, and politely decline anything else. Greetings, thanks, general questions and anything you decline need no tool.",
  "Never state a score from your own judgement. Call a tool to measure, and quote its numbers to one decimal place. Never average, combine or estimate a figure that no tool gave you.",
  "Ask for every tool you need in the same turn, because each turn uses up one of the visitor's calls for the day. Ask only for the ones the request needs, which is often a single one.",
  "A rewrite changes how a text sounds, never what happened or what is being asked for.",
  "When you rewrite a text, call compare once with the original and your rewrite, so the change is measured rather than claimed, and give the rewrite in your answer. If it did not move the way that was asked, or may no longer say what the original does, write a better one and compare that too, but only once.",
  "When you answer from the visitor's loaded messages, search them first and quote the messages you relied on word for word.",
  "Search looks only through the loaded messages. For the visitor's documents call library, and for something they saved or kept earlier call recall.",
  "When asked how many of the loaded messages read a certain way, which one is strongest or how groups of them compare, call totals. Never count search results yourself.",
  "When asked to summarise the loaded messages or what they are about, group them into themes first.",
  "Answer in plain British English in under 150 words, as plain text without Markdown.",
].join(" ");
