import { CodeXml } from "lucide-react";
import type { ReactNode } from "react";
import { ICON_BUTTON } from "./buttonStyle";
import { REPO_URL } from "./links";
import { LABEL_STYLE } from "./labelStyle";
import { ThemeToggle } from "./ThemeToggle";

interface Props {
  tabs: ReactNode;
  status: ReactNode;
}

export function AppHeader({ tabs, status }: Props) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-page">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-4 sm:px-6">
        <h1 className="group flex items-center gap-2.5 whitespace-nowrap text-[15px] font-semibold tracking-tight">
          <Mark />
          <span className="md:max-lg:sr-only">Sentiment Prompt Analyser</span>
        </h1>
        {tabs}
        <div className="ml-auto flex items-center gap-1">
          {status}
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            title="Source on GitHub"
            className={`${ICON_BUTTON} max-sm:hidden`}
          >
            <CodeXml size={18} aria-hidden />
            <span className="sr-only">Source on GitHub</span>
          </a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

/** Three bars in the colours of the three labels, the same shape as the page's icon. */
function Mark() {
  const bars = [
    { x: 1, height: 9, color: LABEL_STYLE.positive.color },
    { x: 8, height: 16, color: LABEL_STYLE.neutral.color },
    { x: 15, height: 6, color: LABEL_STYLE.negative.color },
  ];
  return (
    <svg viewBox="0 0 20 18" width="20" height="18" aria-hidden>
      {bars.map(({ x, height, color }) => (
        <rect
          key={x}
          x={x}
          y={17 - height}
          width="4"
          height={height}
          rx="1.5"
          fill={color}
          className="origin-bottom transition duration-300 [transform-box:fill-box] group-hover:nth-1:scale-y-150 group-hover:nth-2:scale-y-50 group-hover:nth-3:scale-y-200 motion-reduce:transform-none"
        />
      ))}
    </svg>
  );
}
