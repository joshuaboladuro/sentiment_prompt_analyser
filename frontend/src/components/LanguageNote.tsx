import { Languages } from "lucide-react";
import { useForeignCount } from "@/analysis/useForeignCount";
import { Notice } from "./Notice";

/** Says so when messages are probably not in English, which is all the scoring model learned. */
export function LanguageNote({ messages }: { messages: string[] }) {
  const foreign = useForeignCount(messages);
  if (foreign === 0) return null;
  return (
    <Notice icon={Languages}>
      <span className="font-semibold">Probably not in English.</span>{" "}
      {messages.length > 1 &&
        `That goes for ${foreign.toLocaleString("en-GB")} of these ${messages.length.toLocaleString("en-GB")} messages. `}
      The scoring model only learned from English, so these percentages can be well off.
    </Notice>
  );
}
