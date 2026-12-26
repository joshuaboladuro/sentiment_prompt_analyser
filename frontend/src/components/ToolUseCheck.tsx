import results from "@/evals/toolUse.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const TOOL_NAMES: Record<string, string> = {
  classify: "Score",
  word_impact: "Word impact",
  recall: "Kept answers",
  totals: "Counts",
  "no tool": "No tool needed",
};

const { requests, rightTool, onlyRightTool, copiedExactly, figuresHold, kinds, model } = results;

/** Shows how well the chat picks its tools, from the file the eval script writes. */
export function ToolUseCheck() {
  return (
    <EvalDetail
      title="Does the chat pick the right tool?"
      finding={
        <>
          For {percent(rightTool)} of {requests} requests it used the tool that was needed, or none
          when none was. It went straight to that tool and no other for {percent(onlyRightTool)}.
          Every figure in the answer came from a tool in {percent(figuresHold.share)} of the{" "}
          {figuresHold.answers} answers that used one.
        </>
      }
      note={
        <>
          Checked with {model}, a small open model run at 4 bits on an ordinary processor. The chat
          starts with a larger one, which has not been measured. The requests were written for this
          project. It passed on the visitor&apos;s words exactly in {percent(copiedExactly.share)}{" "}
          of {copiedExactly.texts} calls. A real figure can still be read the wrong way round, and
          this does not check for that.
        </>
      }
    >
      <ShareList
        name="Right, by the tool needed"
        shares={kinds.map(({ tool, requests: asked, right }) => [
          TOOL_NAMES[tool] ?? tool,
          right / asked,
        ])}
      />
    </EvalDetail>
  );
}
