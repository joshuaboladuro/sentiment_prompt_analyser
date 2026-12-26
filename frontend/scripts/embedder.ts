import { env, pipeline } from "@huggingface/transformers";
import { spaceEmoji } from "../src/analysis/emoji";

export type Embed = (text: string) => Promise<number[]>;

/** The app's own embedding model, read from the files the browser downloads. */
export async function openEmbedder(): Promise<Embed> {
  env.allowRemoteModels = false;
  env.localModelPath = "public/models/";
  const extract = await pipeline("feature-extraction", "embeddings", { dtype: "q8" });
  return async (text) => {
    const embedding = await extract(spaceEmoji(text), { pooling: "mean", normalize: true });
    return (embedding.tolist() as number[][])[0];
  };
}
