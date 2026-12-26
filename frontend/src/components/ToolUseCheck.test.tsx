import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import requests from "@/evals/toolRequests.json";
import results from "@/evals/toolUse.json";
import { ToolUseCheck } from "./ToolUseCheck";

test("shows a bar for every tool and one for needing none", () => {
  render(<ToolUseCheck />);

  expect(screen.getAllByRole("term")).toHaveLength(results.kinds.length);
  expect(screen.getByText("No tool needed")).toBeTruthy();
});

test("was measured on the requests in the repo", () => {
  expect(results.requests).toBe(requests.length);
});
