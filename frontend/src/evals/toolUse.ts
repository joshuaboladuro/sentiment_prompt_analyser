import { unmeasuredFigures } from "@/agent/numberCheck";
import { rounded } from "./rounded";

/** One tool call from a chat, with what came back. */
export interface Step {
  tool: string;
  input: Record<string, unknown>;
  output: string;
}

export interface ToolRun {
  request: string;
  /** The tool the request needs, or null when it should be answered without one. */
  wants: string | null;
  steps: Step[];
  /** What the model said in the end, or null when it never got there. */
  answer: string | null;
}

const NO_TOOL = "no tool";
/** The inputs that should hold the visitor's own words. A rewrite or a search is the model's to word. */
const COPIED_INPUTS = ["text", "before"];

const share = (part: unknown[], whole: unknown[]) =>
  whole.length === 0 ? null : rounded(part.length / whole.length);

export function choseRight({ wants, steps }: ToolRun): boolean {
  return wants === null ? steps.length === 0 : steps.some(({ tool }) => tool === wants);
}

/** Whether it went for the right tool and nothing else, since every extra one keeps the visitor waiting. */
function choseOnlyRight(run: ToolRun): boolean {
  return choseRight(run) && run.steps.every(({ tool }) => tool === run.wants);
}

/** The texts a run measured for a request that quotes one, which should be word for word as quoted. */
function copiedTexts({ request, steps }: ToolRun): string[] {
  if (!request.includes('"')) return [];
  return steps
    .flatMap(({ input }) => COPIED_INPUTS.map((name) => input[name]))
    .filter((text) => typeof text === "string");
}

function strayFigures({ request, steps, answer }: ToolRun): string[] {
  return unmeasuredFigures(answer ?? "", [request, ...steps.map(({ output }) => output)]);
}

/** The tool a run went to first instead of the right one, most common first. */
function mostlyInstead(wrong: ToolRun[]): string | null {
  const first = wrong.map(({ steps }) => steps[0]?.tool ?? NO_TOOL);
  const count = (tool: string) => first.filter((other) => other === tool).length;
  return first.toSorted((a, b) => count(b) - count(a))[0] ?? null;
}

function scoreKind(tool: string | null, runs: ToolRun[]) {
  const asked = runs.filter(({ wants }) => wants === tool);
  const wrong = asked.filter((run) => !choseRight(run));
  return {
    tool: tool ?? NO_TOOL,
    requests: asked.length,
    right: asked.length - wrong.length,
    instead: mostlyInstead(wrong),
  };
}

/** How well a model used the chat's tools over a list of requests. */
export function scoreToolUse(runs: ToolRun[]) {
  const answered = runs.filter(({ answer }) => answer !== null);
  const texts = runs.flatMap((run) => copiedTexts(run).map((text) => ({ text, run })));
  const measured = answered.filter(({ steps }) => steps.length > 0);
  return {
    requests: runs.length,
    rightTool: share(runs.filter(choseRight), runs),
    onlyRightTool: share(runs.filter(choseOnlyRight), runs),
    answered: share(answered, runs),
    copiedExactly: {
      texts: texts.length,
      share: share(
        texts.filter(({ text, run }) => run.request.includes(text)),
        texts,
      ),
    },
    figuresHold: {
      answers: measured.length,
      share: share(
        measured.filter((run) => strayFigures(run).length === 0),
        measured,
      ),
    },
    kinds: [...new Set(runs.map(({ wants }) => wants))].map((tool) => scoreKind(tool, runs)),
  };
}
