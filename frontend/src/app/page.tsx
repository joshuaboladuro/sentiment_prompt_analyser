import { Card } from "@/components/Card";
import { ModelFacts } from "@/components/ModelFacts";
import { SentimentApp } from "@/components/SentimentApp";
import { StalledNotice } from "@/components/StalledNotice";
import { ThemeToggle } from "@/components/ThemeToggle";

const REPO_URL = "https://github.com/joshuaboladuro/sentiment_prompt_analyser";

export default function Page() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-6 sm:py-16">
      <header className="mb-6 flex items-start justify-between gap-4 sm:mb-10">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-5xl">
            Sentiment Prompt Analyser
          </h1>
          <p className="mt-2 text-base text-zinc-500 dark:text-zinc-400 sm:mt-3 sm:text-lg">
            Type anything and see how positive, neutral and negative it reads, to one decimal place,
            with the emotions, intent, topic and tone behind it. Small open models do the scoring
            inside your browser, and a lab finds which language model answers best on your own text.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <StalledNotice />
      <SentimentApp />

      <Card className="mt-6" aria-label="About the model">
        <ModelFacts />
      </Card>

      <footer className="mt-12 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
        <span>
          Built by{" "}
          <a
            href="https://github.com/joshuaboladuro"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Joshua Boladuro
          </a>
        </span>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          Source on GitHub
        </a>
        <span>
          Scoring happens in your browser. Only the Chat and Model lab tabs send text to a server,
          and this app stores none of it there.
        </span>
      </footer>
    </main>
  );
}
