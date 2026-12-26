import { QUESTIONS, QUESTIONS_PER_SKILL, SCORES, SKILLS } from "@/study/study";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const lowest = SCORES[SCORES.length - 1];
const answersPerSkill = QUESTIONS_PER_SKILL * SCORES.length;

const bySkill = SKILLS.map((skill, index): [string, number] => [
  skill,
  SCORES.reduce((total, score) => total + score.bySkill[index], 0) / answersPerSkill,
]).sort(([, a], [, b]) => a - b);
const [[hardest, hardestShare]] = bySkill;

/** Shows which parts of language the models in the study find hardest. */
export function StudyCheck() {
  return (
    <EvalDetail
      title="How well do language models understand language?"
      finding={
        <>
          {SCORES.length} open and closed models answered {QUESTIONS.length} questions about meaning
          that is not in the words. {hardest} was hardest, with {percent(hardestShare)} right across
          all of them. The lowest score was {lowest.right}, by {lowest.model.name}.
        </>
      }
      note={
        <>
          One run of a small set written for this project. So many models got everything right that
          it cannot rank the best ones. The Study tab has every model, with its time and cost, and
          you can try the questions there.
        </>
      }
    >
      <ShareList name="Right, by skill" shares={bySkill} />
    </EvalDetail>
  );
}
