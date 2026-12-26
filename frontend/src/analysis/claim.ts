import type { LabelGroup } from "./labels";

type ShareLabels = (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;

/** From here up, one version counts as following from the other. */
export const FOLLOWS_FROM = 0.5;

/**
 * How likely it is that one version follows from the other, from 0 to 1. Both ways round are
 * tried and the likelier one counts, because a good rewrite often leaves a detail out or adds one.
 *
 * The label model answers "does this sentence follow from this text?", so handing it the whole
 * other version in place of a label asks the same question of two messages.
 */
export async function sameClaim(
  first: string,
  second: string,
  shareLabels: ShareLabels,
): Promise<number> {
  const follows = async (text: string, claim: string) => {
    const [[[share]]] = await shareLabels(
      [text],
      [{ name: "Claim", template: "{}", labels: [claim] }],
    );
    return share;
  };
  return Math.max(await follows(first, second), await follows(second, first));
}
