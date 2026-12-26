/** A model the provider serves, with its price in dollars per million tokens. */
export interface Model {
  id: string;
  name: string;
  maker: string;
  /** Whether anyone can download the weights and run the model themselves. */
  openWeights: boolean;
  inputPrice: number;
  outputPrice: number;
}

export interface TokenUse {
  input: number;
  output: number;
}

/**
 * Small models, with a few cheap closed ones beside them so there is something to measure against.
 * The id is what the provider calls the model, so change it here when you use another provider.
 */
export const MODELS: Model[] = [
  {
    id: "mistral/ministral-3b",
    name: "Ministral 3B",
    maker: "Mistral",
    openWeights: true,
    inputPrice: 0.1,
    outputPrice: 0.1,
  },
  {
    id: "mistral/ministral-8b",
    name: "Ministral 8B",
    maker: "Mistral",
    openWeights: true,
    inputPrice: 0.15,
    outputPrice: 0.15,
  },
  {
    id: "meta/llama-3.1-8b",
    name: "Llama 3.1 8B",
    maker: "Meta",
    openWeights: true,
    inputPrice: 0.22,
    outputPrice: 0.22,
  },
  {
    id: "nvidia/nemotron-nano-9b-v2",
    name: "Nemotron Nano 9B",
    maker: "NVIDIA",
    openWeights: true,
    inputPrice: 0.06,
    outputPrice: 0.23,
  },
  {
    id: "alibaba/qwen-3-14b",
    name: "Qwen3 14B",
    maker: "Alibaba",
    openWeights: true,
    inputPrice: 0.12,
    outputPrice: 0.24,
  },
  {
    id: "openai/gpt-oss-20b",
    name: "gpt-oss 20B",
    maker: "OpenAI",
    openWeights: true,
    inputPrice: 0.03,
    outputPrice: 0.14,
  },
  {
    id: "google/gemma-4-26b-a4b-it",
    name: "Gemma 4 26B",
    maker: "Google",
    openWeights: true,
    inputPrice: 0.15,
    outputPrice: 0.6,
  },
  {
    id: "anthropic/claude-haiku-5.5",
    name: "Claude Haiku 5.5",
    maker: "Anthropic",
    openWeights: false,
    inputPrice: 0.1,
    outputPrice: 0.5,
  },
  {
    id: "openai/gpt-5.4-nano",
    name: "GPT 5.4 Nano",
    maker: "OpenAI",
    openWeights: false,
    inputPrice: 0.2,
    outputPrice: 1.25,
  },
  {
    id: "google/gemini-3.1-flash-lite",
    name: "Gemini 3.1 Flash Lite",
    maker: "Google",
    openWeights: false,
    inputPrice: 0.25,
    outputPrice: 1.5,
  },
];

export const DEFAULT_MODEL = "openai/gpt-oss-20b";

export function findModel(id: unknown): Model | undefined {
  return MODELS.find((model) => model.id === id);
}

export function costInDollars(model: Model, { input, output }: TokenUse): number {
  return (input * model.inputPrice + output * model.outputPrice) / 1_000_000;
}
