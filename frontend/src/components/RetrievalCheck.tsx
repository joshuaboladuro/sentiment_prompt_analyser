import { CUTOFFS, type RetrievalScore } from "@/evals/retrieval";
import results from "@/evals/retrieval.json";
import { percent, ShareList } from "./ShareList";

const { oneDocument, fullLibrary } = results;

const count = (value: number) => value.toLocaleString("en-GB");

const toShares = ({ recall }: RetrievalScore) =>
  CUTOFFS.map((cutoff, index): [string, number] => [
    cutoff === 1 ? "Came first" : `In the first ${cutoff}`,
    recall[index],
  ]);

/** Shows how often the library finds the passage with the answer, from the file the eval script writes. */
export function RetrievalCheck() {
  return (
    <section className="mt-6 grid gap-x-10 gap-y-4 border-t border-line pt-6 lg:grid-cols-2">
      <div>
        <h2 className="text-sm font-medium text-ink">Does the library find the right passage?</h2>
        <p className="mt-2 text-sm text-soft">
          With one document loaded, a passage holding the answer was in the first five for{" "}
          {percent(oneDocument.meaningAndWords.recall[2])} of {count(oneDocument.questions)}{" "}
          questions. In a library of {count(fullLibrary.passages)} passages it was{" "}
          {percent(fullLibrary.meaningAndWords.recall[2])} of {count(fullLibrary.questions)}.
        </p>
        <p className="mt-2 text-xs text-muted">
          Checked on SQuAD 2.0, a public set of questions about Wikipedia articles. People wrote
          them while looking at the passage, so they share more words with it than a real question
          might. The Model lab gives a model the first five.
        </p>
      </div>
      <div className="space-y-4">
        <ShareList
          name="Meaning and words, as the library searches"
          shares={toShares(oneDocument.meaningAndWords)}
        />
        <ShareList name="Meaning alone" shares={toShares(oneDocument.meaningOnly)} faded />
        <p className="text-xs text-muted">
          One document at a time, {oneDocument.documents} documents of about {oneDocument.passages}{" "}
          passages.
        </p>
      </div>
    </section>
  );
}
