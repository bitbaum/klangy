// The player's sentence boxes ("say what you feel", "change it by saying so"), as
// @bitbaum/chatkit's DictationField: the fleet's one text box with a microphone that
// is never a dead button. The plain <input> stays in the page and stays the truth:
// the player reads and writes it as before, so the same files work without this
// (from a computer's disk, in a phone app). player/js/say.js hands the boxes over.
import {
  DictationField,
  type DictationFieldHandle,
  type DictationFieldProps,
} from "@bitbaum/chatkit/react";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

export type HandedSay = {
  boxes: { input: HTMLInputElement; slot: HTMLElement; label: string }[];
  labels: NonNullable<DictationFieldProps["labels"]>;
  transcribeUrl: string;
};

// the box's own value, past the accessor this file puts on the element
const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
const read = (input: HTMLInputElement): string => String(native?.get?.call(input) ?? "");
const write = (input: HTMLInputElement, next: string) => native?.set?.call(input, next);

function Box({
  input,
  label,
  labels,
  transcribeUrl,
}: HandedSay["boxes"][number] & Omit<HandedSay, "boxes">) {
  const [value, setValue] = useState(() => read(input));
  const handle = useRef<DictationFieldHandle>(null);
  useEffect(() => {
    // the player fills the box itself (an idea pressed, a wish repeated): show that too
    Object.defineProperty(input, "value", {
      configurable: true,
      get: () => read(input),
      set: (next: string) => {
        write(input, String(next));
        setValue(String(next));
      },
    });
    // focus sent to the plain box lands in the one a person sees
    const focus = input.focus.bind(input);
    input.focus = () => handle.current?.focus();
    return () => {
      Reflect.deleteProperty(input, "value");
      input.focus = focus;
    };
  }, [input]);
  return (
    <DictationField
      value={value}
      onValueChange={(next) => {
        setValue(next);
        write(input, next);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }}
      onSubmit={() => input.form?.requestSubmit()}
      multiline={false}
      ariaLabel={label}
      placeholder={input.placeholder}
      maxLength={input.maxLength > 0 ? input.maxLength : undefined}
      voice={{ transcribeUrl, lang: document.documentElement.lang || "en" }}
      labels={labels}
      handleRef={handle}
    />
  );
}

export function mountSay(handed: HandedSay) {
  for (const box of handed.boxes) {
    createRoot(box.slot).render(
      <Box {...box} labels={handed.labels} transcribeUrl={handed.transcribeUrl} />,
    );
    box.input.hidden = true;
    box.slot.hidden = false;
  }
}
