import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { MAX_TEXT_LENGTH } from "@/agent/limits";
import type { AgentResponse } from "@/agent/protocol";
import type { SearchIndex } from "@/analysis/search";
import { AgentPanel, explainRequest } from "./AgentPanel";

const NEGATIVE = { positive: 0.05, neutral: 0.15, negative: 0.8 };

/** Stands in for the route: one answer to the readiness check, then one per turn. */
function stubRoute(check: object, ...turns: AgentResponse[]) {
  const fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
    Response.json(init?.method === "POST" ? turns.shift() : check),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

interface PanelProps {
  open: boolean;
  readMessages?: () => Promise<void>;
  samePoint?: number;
}

function Panel({ open, readMessages = async () => {}, samePoint = 0.9 }: PanelProps) {
  const [prompt, setPrompt] = useState("");
  const [index, setIndex] = useState<SearchIndex | null>(null);
  return (
    <AgentPanel
      open={open}
      labelStatus={{ phase: "ready" }}
      prompt={prompt}
      onPrompt={setPrompt}
      classify={async (texts) => texts.map(() => NEGATIVE)}
      readEmotions={vi.fn()}
      shareLabels={async () => [[[samePoint]]]}
      embed={async (texts) => texts.map(() => [1])}
      groupByMeaning={vi.fn()}
      searchIndex={index}
      onReadMessages={async () => {
        await readMessages();
        setIndex({ messages: ["Late", "Broken"], embeddings: [[1], [1]] });
      }}
    />
  );
}

function renderPanel(open = true) {
  return render(<Panel open={open} />);
}

function answer(text: string, visitorCallsLeft: number): AgentResponse {
  return {
    status: "ok",
    content: [{ type: "text", text }],
    stopReason: "end_turn",
    visitorCallsLeft,
  };
}

function compareCall(before: string, after: string): AgentResponse {
  return {
    status: "ok",
    // The original comes second, because a model may write the inputs in any order.
    content: [{ type: "tool_use", id: "call_1", name: "compare", input: { after, before } }],
    stopReason: "tool_use",
    visitorCallsLeft: 29,
  };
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

test("says the AI features are resting when no key is set, and offers to measure instead", async () => {
  stubRoute({ status: "resting", reason: "not-configured" });
  renderPanel();

  expect(await screen.findByText("AI features are resting, the rest still works.")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
  expect(screen.getByRole("button", { name: "Measure without AI" })).toBeTruthy();
});

test("only says text leaves the browser when the AI can be asked", async () => {
  stubRoute({ status: "ready" });
  const { unmount } = renderPanel();
  expect(await screen.findByText(/Text leaves your browser here/)).toBeTruthy();
  unmount();

  stubRoute({ status: "resting", reason: "not-configured" });
  renderPanel();

  expect(await screen.findByText(/nothing you type here leaves your browser/)).toBeTruthy();
  expect(screen.queryByText(/Text leaves your browser here/)).toBeNull();
});

test("measures the quoted text in the browser while resting, without sending it", async () => {
  const fetchMock = stubRoute({ status: "resting", reason: "not-configured" });
  renderPanel();
  await screen.findByText("AI features are resting, the rest still works.");

  fireEvent.change(screen.getByLabelText("What to ask the AI"), {
    target: { value: 'Why is "It broke." negative?' },
  });
  fireEvent.click(screen.getByRole("button", { name: "Measure without AI" }));

  expect(
    await screen.findByText(/No AI wrote an answer and nothing left your browser/),
  ).toBeTruthy();
  const steps = within(screen.getByRole("region", { name: "AI answer" })).getAllByRole("listitem");
  expect(steps).toHaveLength(4);
  expect(steps[0].textContent).toContain("Scored the sentiment");
  expect(steps[0].textContent).toContain("negative 80.0%");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("asks for quotes when there is nothing to measure while resting", async () => {
  stubRoute({ status: "resting", reason: "not-configured" });
  renderPanel();
  await screen.findByText("AI features are resting, the rest still works.");

  fireEvent.change(screen.getByLabelText("What to ask the AI"), {
    target: { value: "What are people unhappy about?" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Measure without AI" }));

  expect((await screen.findByRole("alert")).textContent).toContain("in double quotes");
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
    answer("It reads as 80.0% negative.", 28),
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
    answer("Done.", 28),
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
  expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
  expect(screen.getByRole("button", { name: "Measure without AI" })).toBeTruthy();
});

test("puts a request back in the box when it was not answered", async () => {
  stubRoute({ status: "ready" }, { status: "resting", reason: "visitor-limit" });
  renderPanel();
  await screen.findByRole("button", { name: "Ask" });
  const box = screen.getByLabelText("What to ask the AI") as HTMLTextAreaElement;

  askFor("Score it");
  expect(box.value).toBe("");

  await waitFor(() => expect(box.value).toBe("Score it"));
});

test("leaves what was typed in the meantime alone", async () => {
  stubRoute({ status: "ready" }, { status: "resting", reason: "visitor-limit" });
  renderPanel();
  await screen.findByRole("button", { name: "Ask" });
  const box = screen.getByLabelText("What to ask the AI") as HTMLTextAreaElement;

  askFor("Score it");
  fireEvent.change(box, { target: { value: "Something else" } });

  await screen.findByText(/You have used your 30 AI calls for today/);
  await act(async () => {});
  expect(box.value).toBe("Something else");
});

test("fills the box from an example request", async () => {
  stubRoute({ status: "ready" });
  renderPanel();

  fireEvent.click(screen.getByRole("button", { name: "Explain a score" }));

  const box = screen.getByLabelText("What to ask the AI") as HTMLTextAreaElement;
  expect(box.value).toMatch(/^Explain why this reads as negative/);
});

test("sends the last answer along with a follow up and keeps both on screen", async () => {
  const fetchMock = stubRoute(
    { status: "ready" },
    answer("It reads as negative.", 29),
    answer("Kinder now.", 28),
  );
  renderPanel();
  await screen.findByText(/The model chooses which tools to run/);

  askFor("Score it");
  await screen.findByText("It reads as negative.");
  askFor("Make it kinder");
  await screen.findByText("Kinder now.");

  const followUp = JSON.parse(fetchMock.mock.calls[2][1]?.body as string);
  expect(followUp.messages).toHaveLength(3);
  expect(followUp.messages[1].content[0].text).toBe("It reads as negative.");
  expect(screen.getByText("It reads as negative.")).toBeTruthy();
});

test("forgets the conversation when started again", async () => {
  const fetchMock = stubRoute({ status: "ready" }, answer("First.", 29), answer("Second.", 28));
  renderPanel();
  await screen.findByText(/The model chooses which tools to run/);
  askFor("Score it");
  await screen.findByText("First.");

  fireEvent.click(screen.getByRole("button", { name: "Start again" }));
  expect(screen.queryByText("First.")).toBeNull();
  askFor("Something new");
  await screen.findByText("Second.");

  expect(JSON.parse(fetchMock.mock.calls[2][1]?.body as string).messages).toHaveLength(1);
});

test("a request to explain a message always fits in the box", () => {
  expect(explainRequest("It broke.")).toBe('Explain how this message reads and why: "It broke."');
  expect(explainRequest("x".repeat(MAX_TEXT_LENGTH))).toHaveLength(MAX_TEXT_LENGTH);
});

test("points out a figure in the answer that no step measured", async () => {
  stubRoute({ status: "ready" }, answer("The group scores 0.5 overall.", 29));
  renderPanel();
  await screen.findByRole("button", { name: "Ask" });

  askFor("How do these read?");

  const note = await screen.findByText("Not measured:");
  expect(note.parentElement?.textContent).toContain("0.5");
});

test("loads messages for an example that asks about them, once", async () => {
  stubRoute({ status: "ready" });
  const readMessages = vi.fn(async () => {});
  render(<Panel open readMessages={readMessages} />);

  fireEvent.click(screen.getByRole("button", { name: "Explain a score" }));
  expect(readMessages).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Summarise the themes" }));
  expect(screen.getByRole("button", { name: "Ask" }).hasAttribute("disabled")).toBe(true);

  expect(await screen.findByText(/2 messages are loaded in the Search tab/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Ask" }).hasAttribute("disabled")).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Ask about loaded messages" }));
  expect(readMessages).toHaveBeenCalledTimes(1);
});

test("says so when the messages could not be read", async () => {
  stubRoute({ status: "ready" });
  render(<Panel open readMessages={() => Promise.reject(new Error("offline"))} />);

  fireEvent.click(screen.getByRole("button", { name: "Summarise the themes" }));

  expect(await screen.findByText(/The messages could not be read/)).toBeTruthy();
});

test("shows a comparison with the original first, however the model wrote it", async () => {
  stubRoute(
    { status: "ready" },
    compareCall("It is late.", "It is on its way."),
    answer("It is on its way.", 28),
  );
  renderPanel();
  await screen.findByText(/The model chooses which tools to run/);

  askFor("Make it kinder");

  const step = (await screen.findByText("Compared the two versions")).closest("li")!;
  expect(step.textContent).toMatch(/It is late\..*It is on its way\./);
  const drawn = await within(step).findByText("After");
  expect(drawn.parentElement?.textContent).toBe("AfterPositive 5.0%Neutral 15.0%Negative 80.0%");
});

test("measures the rewrite in the answer when the model changed it, and says so", async () => {
  stubRoute(
    { status: "ready" },
    compareCall("You are late.", "Are you running late?"),
    answer('Try "Is everything all right?"', 28),
  );
  renderPanel();
  await screen.findByRole("button", { name: "Ask" });

  askFor('Make this kinder: "You are late."');

  expect(await screen.findByText("Different wording:")).toBeTruthy();
  const step = screen.getByText("Measured the version in the answer").closest("details");
  expect(step?.textContent).toContain("Is everything all right?");
  expect(screen.queryByText("Read both versions:")).toBeNull();
});

test("asks for a second look at a rewrite that may have changed the point", async () => {
  stubRoute(
    { status: "ready" },
    compareCall("It is late.", "It is right on time."),
    answer('"It is right on time."', 28),
  );
  render(<Panel open samePoint={0.04} />);
  await screen.findByRole("button", { name: "Ask" });

  askFor('Make this kinder: "It is late."');

  expect(await screen.findByText("Read both versions:")).toBeTruthy();
  expect(screen.queryByText("Different wording:")).toBeNull();
});
