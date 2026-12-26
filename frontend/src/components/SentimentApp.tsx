"use client";

import { MotionConfig } from "framer-motion";
import { useCallback, useState, type ReactNode } from "react";
import { MAX_MESSAGES } from "@/analysis/batch";
import { NOTHING_BESIDE, type Beside } from "@/analysis/beside";
import { messagesFromLines } from "@/analysis/loadFile";
import { buildIndex, type SearchIndex } from "@/analysis/search";
import { useAnalysis } from "@/analysis/useAnalysis";
import { AgentPanel, explainRequest } from "./AgentPanel";
import { AppHeader } from "./AppHeader";
import { BatchPanel } from "./BatchPanel";
import { ComparePanel } from "./ComparePanel";
import { EXAMPLE_REVIEWS, EXAMPLE_REVIEWS_BESIDE } from "./examples";
import { LabPanel } from "./LabPanel";
import { ModelProgress } from "./ModelProgress";
import { ModePanel, ModeTabs, type Mode } from "./ModeTabs";
import { SearchPanel } from "./SearchPanel";
import { SinglePanel } from "./SinglePanel";
import { StalledNotice } from "./StalledNotice";
import { StudyPanel } from "./StudyPanel";

export function SentimentApp({ children }: { children?: ReactNode }) {
  const {
    status,
    embeddingStatus,
    labelStatus,
    restart,
    classify,
    readEmotions,
    embed,
    shareLabels,
    groupByMeaning,
  } = useAnalysis();
  const [mode, setMode] = useState<Mode>("single");
  const [searchInput, setSearchInput] = useState("");
  const [searchBeside, setSearchBeside] = useState(NOTHING_BESIDE);
  const [searchIndex, setSearchIndex] = useState<SearchIndex | null>(null);
  const [agentPrompt, setAgentPrompt] = useState("");

  const askAboutMessage = (message: string) => {
    setAgentPrompt(explainRequest(message));
    setMode("agent");
  };

  const showMessageTab = useCallback(() => setMode("single"), []);

  const replaceSearchInput = (text: string, beside: Beside) => {
    setSearchInput(text);
    setSearchBeside(beside);
  };

  /** Reads what is waiting in the Search tab, or made up reviews when that is empty. */
  const readMessages = async () => {
    const waiting = messagesFromLines(searchInput);
    if (waiting.length > MAX_MESSAGES) throw new Error("Too many messages to read at once.");
    const [messages, beside] =
      waiting.length > 0 ? [waiting, searchBeside] : [EXAMPLE_REVIEWS, EXAMPLE_REVIEWS_BESIDE];
    setSearchIndex({ ...(await buildIndex(messages, embed)), beside });
    replaceSearchInput(messages.join("\n"), beside);
  };

  return (
    <MotionConfig reducedMotion="user">
      <AppHeader
        tabs={<ModeTabs mode={mode} onChange={setMode} />}
        status={<ModelProgress status={status} onRetry={restart} />}
      />
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 sm:pt-8 md:pb-12">
        <StalledNotice />
        <ModePanel mode="single" active={mode}>
          <SinglePanel
            status={status}
            classify={classify}
            emotionStatus={embeddingStatus}
            readEmotions={readEmotions}
            labelStatus={labelStatus}
            shareLabels={shareLabels}
            onAskAi={askAboutMessage}
            onSharedLink={showMessageTab}
          />
        </ModePanel>
        <ModePanel mode="compare" active={mode}>
          <ComparePanel
            classify={classify}
            embed={embed}
            shareLabels={shareLabels}
            labelStatus={labelStatus}
          />
        </ModePanel>
        <ModePanel mode="batch" active={mode}>
          <BatchPanel
            classify={classify}
            readEmotions={readEmotions}
            embed={embed}
            groupByMeaning={groupByMeaning}
          />
        </ModePanel>
        <ModePanel mode="search" active={mode}>
          <SearchPanel
            embed={embed}
            classify={classify}
            input={searchInput}
            beside={searchBeside}
            onInput={replaceSearchInput}
            index={searchIndex}
            onIndex={setSearchIndex}
          />
        </ModePanel>
        <ModePanel mode="agent" active={mode}>
          <AgentPanel
            open={mode === "agent"}
            labelStatus={labelStatus}
            prompt={agentPrompt}
            onPrompt={setAgentPrompt}
            classify={classify}
            readEmotions={readEmotions}
            shareLabels={shareLabels}
            embed={embed}
            groupByMeaning={groupByMeaning}
            searchIndex={searchIndex}
            onReadMessages={readMessages}
          />
        </ModePanel>
        <ModePanel mode="lab" active={mode}>
          <LabPanel open={mode === "lab"} embed={embed} />
        </ModePanel>
        <ModePanel mode="study" active={mode}>
          <StudyPanel />
        </ModePanel>
        {children}
      </main>
    </MotionConfig>
  );
}
