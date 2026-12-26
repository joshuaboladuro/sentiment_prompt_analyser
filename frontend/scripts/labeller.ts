import { env, pipeline } from "@huggingface/transformers";
import { spaceEmoji } from "../src/analysis/emoji";
import { inAskedOrder, type LabelGroup, type RankedLabels } from "../src/analysis/labels";

/** The app's own label model, read from the files the browser downloads. */
export async function openLabeller() {
  env.allowRemoteModels = false;
  env.localModelPath = "public/models/";
  const label = await pipeline("zero-shot-classification", "labels", { dtype: "fp32" });
  return (texts: string[], groups: LabelGroup[]) =>
    Promise.all(
      texts.map((text) =>
        Promise.all(
          groups.map(async ({ labels, template }) => {
            const ranked = await label(spaceEmoji(text), labels, { hypothesis_template: template });
            return inAskedOrder(labels, ranked as RankedLabels);
          }),
        ),
      ),
    );
}
