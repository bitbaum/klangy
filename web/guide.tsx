// "Ask anything" in the guide of Mix and Make: @bitbaum/chatkit's thread and composer, so the
// microphone, Retry and the failure states are the fleet's and not a second chat.
// player/js/guide.js hands over the slot, the words and what is on the page; an
// answer may name a control, and the player rings it.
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
};

type Said = { answer: string | null; point?: string };

function Guide({ handed, voice }: { handed: HandedGuide; voice: ComposerLabelOverrides }) {
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [sending, setSending] = useState(false);
  const [asks, setAsks] = useState(handed.asks);
  const turn = useRef(0);
  useEffect(() => {
    const other = () => setAsks(handed.asks());
    document.addEventListener("klangy:guide", other);
    return () => document.removeEventListener("klangy:guide", other);
  }, [handed]);

  async function send(question: string, earlier: ChatMessageData[]) {
    const id = String(++turn.current);
    setMessages([...earlier, { id: `q${id}`, role: "user", content: question }]);
    setSending(true);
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
    setSending(false);
    setMessages((now) => [
      ...now,
      said?.answer
        ? { id: `a${id}`, role: "assistant", content: said.answer }
        : { id: `a${id}`, role: "assistant", content: handed.labels.failed, failed: true },
    ]);
    if (said?.point) handed.point(said.point);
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
        voice={{ transcribeUrl: handed.transcribeUrl, lang: handed.language }}
        labels={{ ...voice, send: handed.labels.send }}
      />
    </>
  );
}

export function mountGuide(handed: HandedGuide, voice: ComposerLabelOverrides = {}) {
  createRoot(handed.slot).render(<Guide handed={handed} voice={voice} />);
}
