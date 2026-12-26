import { Smile } from "lucide-react";
import { hasEmoji, hasWords } from "@/analysis/emoji";
import { Notice } from "./Notice";

/** Says so when messages use emoji, or have no words at all, since the models only read words. */
export function EmojiNote({ texts }: { texts: string[] }) {
  if (texts.length === 1 && !hasWords(texts[0])) {
    return (
      <Notice icon={Smile}>
        <span className="font-semibold">There are no words here.</span> Words are all the model
        reads, so these scores say nothing about the message.
      </Notice>
    );
  }

  const count = texts.filter(hasEmoji).length;
  if (count === 0) return null;
  return (
    <Notice icon={Smile}>
      <span className="font-semibold">
        {texts.length === 1
          ? "The model cannot read emoji."
          : `${count} of ${texts.length} messages use emoji the model cannot read.`}
      </span>{" "}
      It sees them all as the same symbol, happy or angry, so go by the words.
    </Notice>
  );
}
