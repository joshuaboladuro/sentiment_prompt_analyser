const REVISION = "eee5fdbf62f8613a7812b03419e6b29617b74fd1";
const DATASET_URL = `https://raw.githubusercontent.com/rajpurkar/SQuAD-explorer/${REVISION}/dataset/dev-v2.0.json`;

/** A Wikipedia article with the questions people wrote about each of its paragraphs. */
export interface Article {
  title: string;
  paragraphs: {
    context: string;
    /** An impossible question looks as if the paragraph answers it, but it does not. */
    qas: { question: string; is_impossible: boolean; answers: { text: string }[] }[];
  }[];
}

/** The development set of SQuAD 2.0. */
export async function downloadArticles(): Promise<Article[]> {
  const response = await fetch(DATASET_URL);
  if (!response.ok) throw new Error(`Could not download the questions: HTTP ${response.status}`);
  const { data } = (await response.json()) as { data: Article[] };
  return data;
}
