import { ChevronDown } from "lucide-react";
import metrics from "../../public/models/sentiment/metrics.json";
import { EVALS } from "./evalList";
import { EvalsView } from "./EvalsView";
import { AUTHOR_URL, REPO_URL } from "./links";

const LINK = "underline underline-offset-2 hover:text-ink";

export function AppFooter() {
  return (
    <footer className="mt-10 space-y-6">
      <details className="group rounded-xl border border-line bg-surface">
        <summary className="flex list-none items-center gap-3 px-5 py-4 text-sm sm:px-6 [&::-webkit-details-marker]:hidden">
          <span className="font-medium">How accurate is it?</span>
          <span className="text-muted max-sm:hidden">
            {(metrics.accuracy * 100).toFixed(1)}% on {metrics.examples.toLocaleString("en-GB")}{" "}
            public test tweets, and {EVALS.length - 1} more tests
          </span>
          <ChevronDown
            size={18}
            aria-hidden
            className="ml-auto text-muted transition group-open:rotate-180"
          />
        </summary>
        <section aria-label="Test results" className="border-t border-line px-5 py-6 sm:px-6">
          <EvalsView />
        </section>
      </details>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span>
          © 2025-2026{" "}
          <a href={AUTHOR_URL} target="_blank" rel="noreferrer" className={LINK}>
            Joshua Boladuro
          </a>
        </span>
        <a href={REPO_URL} target="_blank" rel="noreferrer" className={LINK}>
          Source on GitHub
        </a>
        <span>Only Chat and Model lab send text to a server, and this app stores none of it.</span>
      </p>
    </footer>
  );
}
