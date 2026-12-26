"use client";

import { MotionConfig } from "framer-motion";
import { useState } from "react";
import type { SearchIndex } from "@/analysis/search";
import { useAnalysis } from "@/analysis/useAnalysis";
import { AgentPanel, explainRequest } from "./AgentPanel";
import { BatchPanel } from "./BatchPanel";
import { ComparePanel } from "./ComparePanel";
import { LabPanel } from "./LabPanel";
import { ModelProgress } from "./ModelProgress";
import { ModePanel, ModeTabs, type Mode } from "./ModeTabs";
import { SearchPanel } from "./SearchPanel";
import { SinglePanel } from "./SinglePanel";

export function SentimentApp() {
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
  const [searchIndex, setSearchIndex] = useState<SearchIndex | null>(null);
  const [agentPrompt, setAgentPrompt] = useState("");

  const askAboutMessage = (message: string) => {
    setAgentPrompt(explainRequest(message));
    setMode("agent");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ModeTabs mode={mode} onChange={setMode} />
          <div className="sm:w-80">
            <ModelProgress status={status} onRetry={restart} />
          </div>
        </div>

        <ModePanel mode="single" active={mode}>
          <SinglePanel
            status={status}
            classify={classify}
            emotionStatus={embeddingStatus}
            readEmotions={readEmotions}
            labelStatus={labelStatus}
            shareLabels={shareLabels}
            onAskAi={askAboutMessage}
          />
        </ModePanel>
        <ModePanel mode="compare" active={mode}>
          <ComparePanel classify={classify} embed={embed} />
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
          />
        </ModePanel>
        <ModePanel mode="lab" active={mode}>
          <LabPanel open={mode === "lab"} embed={embed} />
        </ModePanel>
      </div>
    </MotionConfig>
  );
}
