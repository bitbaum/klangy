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
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";

export type HandedSay = {
  boxes: SayBox[];
  labels: NonNullable<DictationFieldProps["labels"]>;
  transcribeUrl: string;
  /** Put here once this file runs: a box made after that (Mix draws its own) is given to it. */
  mount?: (box: SayBox) => void;
};
type SayBox = { input: HTMLInputElement; slot: HTMLElement; label: string };

// the box's own value, past the accessor this file puts on the element
const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
const read = (input: HTMLInputElement): string => String(native?.get?.call(input) ?? "");
const write = (input: HTMLInputElement, next: string) => native?.set?.call(input, next);

/**
 * One plain box, joined to the one a person sees. Made outside React, since it
 * changes the element itself: whatever the player writes into the box shows in
 * the field, and focus sent to the box lands in the field.
 */
function join(input: HTMLInputElement) {
  const heard = new Set<() => void>();
  let focus: (() => void) | null = null;
  Object.defineProperty(input, "value", {
    configurable: true,
    get: () => read(input),
    set: (next: string) => {
      write(input, String(next));
      heard.forEach((tell) => tell());
    },
  });
  input.focus = () => focus?.();
  // what a box asks for changes with what lies on the record above it
  new MutationObserver(() => heard.forEach((tell) => tell())).observe(input, {
    attributes: true,
    attributeFilter: ["placeholder"],
  });
  return {
    subscribe(tell: () => void) {
      heard.add(tell);
      return () => heard.delete(tell);
    },
    value: () => read(input),
    placeholder: () => input.placeholder,
    /** What a person typed or said: the player hears it as typing. */
    typed(next: string) {
      write(input, next);
      heard.forEach((tell) => tell());
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
    submit: () => input.form?.requestSubmit(),
    focusGoesTo(to: (() => void) | null) {
      focus = to;
    },
  };
}
type Joined = ReturnType<typeof join>;

function Box({
  box,
  label,
  maxLength,
  labels,
  transcribeUrl,
}: {
  box: Joined;
  label: string;
  maxLength?: number;
  labels: HandedSay["labels"];
  transcribeUrl: string;
}) {
  const value = useSyncExternalStore(box.subscribe, box.value);
  const placeholder = useSyncExternalStore(box.subscribe, box.placeholder);
  const handle = useRef<DictationFieldHandle>(null);
  useEffect(() => {
    box.focusGoesTo(() => handle.current?.focus());
    return () => box.focusGoesTo(null);
  }, [box]);
  return (
    <DictationField
      value={value}
      onValueChange={box.typed}
      onSubmit={box.submit}
      multiline={false}
      ariaLabel={label}
      placeholder={placeholder}
      maxLength={maxLength}
      voice={{ transcribeUrl, lang: document.documentElement.lang || "en" }}
      labels={labels}
      handleRef={handle}
    />
  );
}

export function mountSay(handed: HandedSay) {
  const mount = ({ input, slot, label }: SayBox) => {
    createRoot(slot).render(
      <Box
        box={join(input)}
        label={label}
        maxLength={input.maxLength > 0 ? input.maxLength : undefined}
        labels={handed.labels}
        transcribeUrl={handed.transcribeUrl}
      />,
    );
    input.hidden = true;
    slot.hidden = false;
  };
  handed.boxes.forEach(mount);
  handed.mount = mount;
}
