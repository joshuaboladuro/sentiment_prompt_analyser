import metrics from "../../public/models/language/metrics.json";
import sentiment from "../../public/models/language/sentiment.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const byLanguage = Object.entries(sentiment).sort(([, a], [, b]) => b.right - a.right);
const labels = 3;

/** Shows how far the scores fall outside English and how often the page says so, from saved results. */
export function LanguageCheck() {
  return (
    <EvalDetail
      title="Does it notice when a message is not in English?"
      finding={
        <>
          The sentiment model only learned English. It is right for{" "}
          {percent(sentiment.english.right)} of English tweets but {percent(sentiment.french.right)}{" "}
          of French ones, where a guess would get {percent(1 / labels)}. So the page checks the
          language first. It noticed {percent(metrics.phrases.caught)} of phrases in{" "}
          {metrics.phrases.languages} other languages and wrongly questioned{" "}
          {percent(metrics.tweets.questioned)} of English tweets.
        </>
      }
      note={
        <>
          The bars are 870 public tweets in each language, with as many positive as neutral and
          negative. Hindi written in English letters is the weak spot, with the note on only{" "}
          {percent(sentiment.hindi.questioned)} of those tweets. Messages under four words are left
          alone unless they use another alphabet.
        </>
      }
    >
      <ShareList
        name="Right sentiment, by language"
        shares={byLanguage.map(([language, { right }]) => [language, right])}
      />
    </EvalDetail>
  );
}
