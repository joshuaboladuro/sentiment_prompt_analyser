import { claimAccess, isConfigured } from "@/agent/access";
import { askModel } from "@/agent/gateway";
import { refusalMessage } from "@/agent/gatewayError";
import { MAX_OUTPUT_TOKENS } from "@/agent/limits";
import { InvalidRequest } from "@/agent/messages";
import { costInDollars } from "@/agent/models";
import { ANSWER_PROMPT, parseQuestion, type AnswerResponse } from "@/library/question";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function reply(body: AnswerResponse, status = 200): Response {
  return Response.json(body, { status });
}

/** Answers one question from the passages sent with it, using one open weight model. */
export async function POST(request: Request): Promise<Response> {
  if (!isConfigured(request.headers)) {
    return reply({ status: "resting", reason: "not-configured" }, 503);
  }

  let parsed;
  try {
    parsed = parseQuestion(await request.json().catch(() => null));
  } catch (error) {
    if (error instanceof InvalidRequest) {
      return reply({ status: "invalid", message: error.message }, 400);
    }
    throw error;
  }

  try {
    const access = await claimAccess(request.headers);
    if (!access.allowed) {
      return reply({ status: "resting", reason: access.reason }, access.status);
    }

    const { model, prompt } = parsed;
    const started = performance.now();
    const { content, tokens } = await askModel(
      {
        model: model.id,
        system: ANSWER_PROMPT,
        messages: [{ role: "user", content: [{ type: "text", text: prompt }] }],
        maxTokens: MAX_OUTPUT_TOKENS,
      },
      access.provider,
    );
    return reply({
      status: "ok",
      answer: content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("\n\n"),
      milliseconds: Math.round(performance.now() - started),
      dollars: costInDollars(model, tokens),
      tokens: tokens.input + tokens.output,
      visitorCallsLeft: access.visitorCallsLeft,
    });
  } catch (error) {
    console.error("The answer route could not answer:", error);
    const message = refusalMessage(error, parsed.model);
    if (message) return reply({ status: "invalid", message }, 503);
    return reply({ status: "resting", reason: "unavailable" }, 503);
  }
}
