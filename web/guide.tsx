// The chat, on every page of the player: @bitbaum/chatkit's thread and composer, so the
// microphone, Retry and the failure states are the fleet's and not a second chat.
// player/js/guide.js hands over the slot, the words and what is on the page. What somebody says
// the player does itself where it can (`say`); else a model answers, may name a control, which
// the player rings, and may give orders, which the player carries out.
import {
  ChatStarters,
  ChatThread,
  Composer,
  type ChatMessageData,
  type ComposerLabelOverrides,
} from "@bitbaum/chatkit/react";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

export type HandedGuide = {
  slot: HTMLElement;
  askUrl: string;
  transcribeUrl: string;
  language: string;
  labels: { send: string; failed: string; title: string };
  /** For the page that is open; "klangy:guide" is heard when that is another one. */
  asks: () => { placeholder: string; starters: string[] };
  context: () => unknown;
  point: (name: string) => boolean;
  /** Does what was said; null where a model has to read it. */
  say: (words: string) => Promise<Done | null>;
  /** No model answered: does it as well as it is understood without one. */
  anyway: (words: string) => Promise<Done | null>;
  carryOut: (orders: unknown[], answer: string) => Promise<Done>;
  /** Draws a planned set; `act` takes the answer to what was pressed on it, if there is one. */
  draw: (host: HTMLElement, night: Night, act: (next: Done | null) => void) => void;
};

/** A set the player planned: only the player looks into it. */
type Night = { readonly stops: readonly unknown[] };
type Done = { answer: string; night?: Night };
type Said = { answer: string | null; point?: string; do?: unknown[] };
type Message = ChatMessageData & { night?: Night };

function NightCard({
  night,
  handed,
  act,
}: {
  night: Night;
  handed: HandedGuide;
  act: (next: Done | null) => void;
}) {
  const host = useRef<HTMLDivElement>(null);
  const press = useRef(act);
  useEffect(() => {
    press.current = act;
  });
  useEffect(() => {
    if (host.current) handed.draw(host.current, night, (next) => press.current(next));
  }, [handed, night]);
  return <div ref={host} />;
}

function Guide({ handed, voice }: { handed: HandedGuide; voice: ComposerLabelOverrides }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const [asks, setAsks] = useState(handed.asks);
  const turn = useRef(0);
  useEffect(() => {
    const other = () => setAsks(handed.asks());
    document.addEventListener("klangy:guide", other);
    return () => document.removeEventListener("klangy:guide", other);
  }, [handed]);

  const answered = (id: string, done: Done | null) =>
    setMessages((now) => [
      ...now,
      done
        ? { id: `a${id}`, role: "assistant", content: done.answer, night: done.night }
        : { id: `a${id}`, role: "assistant", content: handed.labels.failed, failed: true },
    ]);

  async function read(question: string, earlier: Message[]): Promise<Done | null> {
    const said = await fetch(handed.askUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        page: handed.context(),
        before: earlier
          .filter((m) => !m.failed)
          .slice(-6)
          .map((m) => ({ role: m.role, text: m.content.slice(0, 1200) })),
      }),
    })
      .then((r) => (r.ok ? (r.json() as Promise<Said>) : null))
      .catch(() => null);
    if (!said?.answer) return handed.anyway(question);
    if (said.point) handed.point(said.point);
    return said.do?.length ? handed.carryOut(said.do, said.answer) : { answer: said.answer };
  }

  async function send(question: string, earlier: Message[]) {
    const id = String(++turn.current);
    setMessages([...earlier, { id: `q${id}`, role: "user", content: question }]);
    setSending(true);
    const done = await handed
      .say(question)
      .then((known) => known ?? read(question, earlier))
      .catch(() => null);
    setSending(false);
    answered(id, done);
  }

  const retry = () => {
    const asked = messages.findLast((m) => m.role === "user");
    if (asked) void send(asked.content, messages.slice(0, messages.lastIndexOf(asked)));
  };

  return (
    <>
      <ChatThread
        messages={messages}
        live={sending ? { text: "" } : null}
        onRetry={retry}
        readFromQuestion
        renderFooter={(m: Message) =>
          m.night ? (
            <NightCard
              night={m.night}
              handed={handed}
              act={(next) => {
                if (next) answered(String(++turn.current), next);
              }}
            />
          ) : null
        }
        labels={{ failed: handed.labels.failed }}
        empty={
          <ChatStarters
            title={handed.labels.title}
            starters={asks.starters}
            onPick={(question) => void send(question, messages)}
          />
        }
      />
      <Composer
        onSend={(text) => {
          void send(text, messages);
        }}
        placeholder={asks.placeholder}
        sending={sending}
        density="compact"
        layout="inline"
        voice={{ transcribeUrl: handed.transcribeUrl, lang: handed.language }}
        labels={{ ...voice, send: handed.labels.send }}
      />
    </>
  );
}

export function mountGuide(handed: HandedGuide, voice: ComposerLabelOverrides = {}) {
  createRoot(handed.slot).render(<Guide handed={handed} voice={voice} />);
}
