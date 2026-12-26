import { CircleSlash2, Scale, TriangleAlert } from "lucide-react";
import { FOLLOWS_FROM } from "@/analysis/claim";
import type { ModelStatus } from "@/analysis/client";
import results from "@/evals/claim.json";
import { QUIET_BUTTON } from "./buttonStyle";
import { Meter } from "./Meter";
import { Notice } from "./Notice";
import { Section } from "./Section";
import { percent } from "./ShareList";
import { waitingMessage } from "./waitingMessage";

const { opposites, rewrites } = results;

const INFO = `The model that reads intent and topic checks whether one version follows from the other. On ${opposites.pairs.toLocaleString("en-GB")} public pairs it caught ${percent(opposites.claim.caught)} of the ones that say the opposite. It is strict with a change of tone: it also questioned ${percent(rewrites.flagged)} of the polite rewrites that people said keep the point, so read a warning as a reason to look again. It is a 26 MB download, so it only loads when you ask for it.`;

interface Props {
  requested: boolean;
  onRequest: () => void;
  /** From 0 to 1, or null while it is not known yet. */
  likelihood: number | null;
  /** A reason to run the check that needs no model, or null. */
  hint: string | null;
  status: ModelStatus;
}

/** Whether two versions still say the same thing, which closeness in meaning cannot tell. */
export function ClaimCheck({ requested, onRequest, likelihood, hint, status }: Props) {
  if (!requested) {
    return (
      <Section title="Same point?" info={INFO}>
        {hint && (
          <div className="mb-4">
            <Notice icon={CircleSlash2}>{hint}</Notice>
          </div>
        )}
        <button type="button" onClick={onRequest} className={QUIET_BUTTON}>
          <Scale size={16} aria-hidden />
          Check they make the same point
        </button>
      </Section>
    );
  }
  if (likelihood === null) {
    return (
      <Section title="Same point?" info={INFO}>
        <p className="text-sm text-muted">
          {waitingMessage(status, "label", "Checking both versions...")}
        </p>
      </Section>
    );
  }
  return (
    <Section
      title={
        <>
          Same point: <span className="tabular-nums">{percent(likelihood)}</span>
        </>
      }
      info={INFO}
    >
      <Meter value={likelihood} />
      {likelihood < FOLLOWS_FROM && (
        <div className="mt-4">
          <Notice icon={TriangleAlert}>
            <span className="font-semibold">Read both again.</span> Neither version follows from the
            other, so one may say the opposite or something new.
          </Notice>
        </div>
      )}
    </Section>
  );
}
