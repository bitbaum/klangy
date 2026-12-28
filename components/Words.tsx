import { SiteSections } from "@bitbaum/sitekit/react";
import type { ReactNode } from "react";
import { button, buttonQuiet } from "@/components/ui";
import type { WordsPage } from "@/lib/pages";

/** The heading of a page that tells something: what it is, and in the second voice what for. */
export function Said({
  first,
  second,
  children,
}: {
  first: string;
  second: string;
  children?: ReactNode;
}) {
  return (
    <header className="words-top">
      <h1 className="said">
        {first} <em>{second}</em>
      </h1>
      {children}
    </header>
  );
}

/** A page of content/pages: its heading, what to do first, and @bitbaum/sitekit's sections. */
export function Words({
  page,
  sources,
  record = false,
  children,
}: {
  page: WordsPage;
  /** The record with all the music, beside the heading where there is room. */
  record?: boolean;
  /** The heading over where its claims come from. */
  sources?: string;
  children?: ReactNode;
}) {
  return (
    <div className={record ? "words words-front" : "words"}>
      {record && <div className="door-record" aria-hidden />}
      <Said first={page.first} second={page.second}>
        {page.lead.map((text) => (
          <p key={text}>{text}</p>
        ))}
        {page.actions.length > 0 && (
          <div className="words-do">
            {page.actions.map(({ label, href }, i) => (
              <a key={href} href={href} className={i ? buttonQuiet : button}>
                {label}
              </a>
            ))}
          </div>
        )}
      </Said>
      <SiteSections sections={page.sections} />
      {children}
      {page.sources.length > 0 && (
        <section className="words-sources">
          <h2>{sources}</h2>
          <ul>
            {page.sources.map(({ label, href }) => (
              <li key={href}>
                <a href={href} rel="noopener">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
