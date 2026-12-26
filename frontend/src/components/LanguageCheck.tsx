import results from "@/evals/english.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const LANGUAGES_SHOWN = 6;

const { englishComments, others, byLanguage } = results;
const nameOf = new Intl.DisplayNames("en-GB", { type: "language" });
const hardest = Object.entries(byLanguage)
  .sort(([, a], [, b]) => a.flagged - b.flagged)
  .slice(0, LANGUAGES_SHOWN);

const count = (value: number) => value.toLocaleString("en-GB");

/** Shows how well the app notices other languages, from the file the training script writes. */
export function LanguageCheck() {
  return (
    <EvalDetail
      title="Does it notice a message that is not in English?"
      finding={
        <>
          It noticed {percent(others.flagged)} of {count(others.messages)} messages in{" "}
          {Object.keys(byLanguage).length} other languages, and wrongly questioned{" "}
          {percent(englishComments.flagged)} of {count(englishComments.messages)} English comments.
          The scoring model only learned from English, so the page says when a message probably is
          not.
        </>
      }
      note="Checked on a public language set and on comments from Reddit, neither of which it was trained on. Messages of under four words are left out, because the app says nothing about those. English that is mostly names or slang is what it gets wrong most."
    >
      <ShareList
        name={`Noticed, for the ${LANGUAGES_SHOWN} hardest languages`}
        shares={hardest.map(([code, { flagged }]) => [nameOf.of(code) ?? code, flagged])}
      />
    </EvalDetail>
  );
}
