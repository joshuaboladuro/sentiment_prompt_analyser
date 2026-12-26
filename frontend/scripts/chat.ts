import { askModel } from "../src/agent/gateway";
import { MAX_OUTPUT_TOKENS } from "../src/agent/limits";
import type { AgentMessage } from "../src/agent/messages";
import { readProvider } from "../src/agent/provider";
import { runAgent } from "../src/agent/runAgent";
import { runTool, type Analysers } from "../src/agent/runTool";
import { SYSTEM_PROMPT, TOOLS } from "../src/agent/tools";
import { withRetries } from "../src/analysis/retry";
import type { Step } from "../src/evals/toolUse";

interface ChatStep extends Step {
  id: string;
}

/** The model id and the name to show, from the end of the command. */
export function readModel(): { model: string; name: string } {
  const [model, name] = process.argv.slice(2);
  if (!model || !name) throw new Error("Give a model id and the name to show for it.");
  return { model, name };
}

/** The app's own chat, with its loop, prompt, tools and models, for scripts to talk to. */
export function openChat(model: string, analysers: Analysers) {
  const provider = readProvider(new Headers());
  if (!provider) throw new Error("Set MODEL_API_URL first.");

  const send = (messages: AgentMessage[]) =>
    withRetries(() =>
      askModel(
        { model, system: SYSTEM_PROMPT, messages, maxTokens: MAX_OUTPUT_TOKENS, tools: TOOLS },
        provider,
      ),
    );

  return async (request: string): Promise<{ steps: ChatStep[]; answer: string | null }> => {
    const steps: ChatStep[] = [];
    const outcome = await runAgent(request, {
      send: async (messages) => ({ status: "ok", visitorCallsLeft: 0, ...(await send(messages)) }),
      runTool: (tool, input) => runTool(tool, input, analysers),
      onEvent(event) {
        if (event.type === "tool-started") {
          steps.push({ id: event.id, tool: event.name, input: event.input, output: "" });
        }
        if (event.type === "tool-finished") steps[steps.length - 1].output = event.output;
      },
    });
    return { steps, answer: outcome.status === "answered" ? outcome.text : null };
  };
}
