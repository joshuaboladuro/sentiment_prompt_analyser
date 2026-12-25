import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { AgentResponse } from "@/agent/protocol";
import { AgentPanel } from "./AgentPanel";

const NEGATIVE = { positive: 0.05, neutral: 0.15, negative: 0.8 };

/** Stands in for the route: one answer to the readiness check, then one per turn. */
function stubRoute(check: object, ...turns: AgentResponse[]) {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
    Response.json(init?.method === "POST" ? turns.shift() : check),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function renderPanel(open = true) {
  return render(
    <AgentPanel
      open={open}
      labelStatus={{ phase: "ready" }}
      classify={async (texts) => texts.map(() => NEGATIVE)}
      readEmotions={vi.fn()}
      shareLabels={vi.fn()}
      embed={vi.fn()}
      searchIndex={null}
    />,
  );
}

function askFor(request: string) {
  fireEvent.change(screen.getByLabelText("What to ask the AI"), { target: { value: request } });
  fireEvent.click(screen.getByRole("button", { name: "Ask" }));
}

afterEach(() => vi.unstubAllGlobals());

test("leaves the route alone until the tab is opened", () => {
  const fetchMock = stubRoute({ status: "ready" });

  renderPanel(false);

  expect(fetchMock).not.toHaveBeenCalled();
});

test("says the AI features are resting when no key is set, and will not send", async () => {
  stubRoute({ status: "resting", reason: "not-configured" });
  renderPanel();

  expect(await screen.findByText("AI features are resting, the rest still works.")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("What to ask the AI"), { target: { value: "Hello" } });
  expect((screen.getByRole("button", { name: "Ask" }) as HTMLButtonElement).disabled).toBe(true);
});

test("shows each tool step with its numbers, then the answer and the calls left", async () => {
  stubRoute(
    { status: "ready" },
    {
      status: "ok",
      content: [{ type: "tool_use", id: "call_1", name: "classify", input: { text: "It broke." } }],
      stopReason: "tool_use",
      visitorCallsLeft: 29,
    },
    {
      status: "ok",
      content: [{ type: "text", text: "It reads as 80.0% negative." }],
      stopReason: "end_turn",
      visitorCallsLeft: 28,
    },
  );
  renderPanel();
  await screen.findByText(/The model chooses which tools to run/);

  askFor('Score "It broke."');

  expect(await screen.findByText("It reads as 80.0% negative.")).toBeTruthy();
  const [step] = within(screen.getByRole("region", { name: "AI answer" })).getAllByRole("listitem");
  expect(step.textContent).toContain("Scored the sentiment");
  expect(step.textContent).toContain("It broke.");
  expect(step.textContent).toContain("positive 5.0%, neutral 15.0%, negative 80.0%");
  expect(screen.getByText("28 of 30 AI calls left for you today")).toBeTruthy();
});

test("sends the tool result back to the route", async () => {
  const fetchMock = stubRoute(
    { status: "ready" },
    {
      status: "ok",
      content: [{ type: "tool_use", id: "call_1", name: "classify", input: { text: "It broke." } }],
      stopReason: "tool_use",
      visitorCallsLeft: 29,
    },
    { status: "ok", content: [{ type: "text", text: "Done." }], stopReason: "end_turn", visitorCallsLeft: 28 },
  );
  renderPanel();
  await screen.findByText(/The model chooses which tools to run/);

  askFor("Score it");
  await screen.findByText("Done.");

  const lastBody = JSON.parse(fetchMock.mock.calls[2][1]?.body as string);
  expect(lastBody.messages[2].content).toEqual([
    {
      type: "tool_result",
      tool_use_id: "call_1",
      content: "positive 5.0%, neutral 15.0%, negative 80.0%",
    },
  ]);
});

test("starts resting when the visitor's allowance runs out during a run", async () => {
  stubRoute({ status: "ready" }, { status: "resting", reason: "visitor-limit" });
  renderPanel();
  await screen.findByText(/The model chooses which tools to run/);

  askFor("Score it");

  expect(await screen.findByText(/You have used your 30 AI calls for today/)).toBeTruthy();
  expect((screen.getByRole("button", { name: "Ask" }) as HTMLButtonElement).disabled).toBe(true);
});

test("fills the box from an example request", async () => {
  stubRoute({ status: "ready" });
  renderPanel();

  fireEvent.click(screen.getByRole("button", { name: "Explain a score" }));

  const box = screen.getByLabelText("What to ask the AI") as HTMLTextAreaElement;
  expect(box.value).toMatch(/^Explain why this reads as negative/);
});
