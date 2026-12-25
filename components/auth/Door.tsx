/**
 * The way in: what it is for on the left, on the right the record with every
 * piece on it (scripts/record.mjs).
 */
export function Door({
  title,
  second,
  lead,
  children,
}: {
  title: string;
  second: string;
  lead: string;
  children: React.ReactNode;
}) {
  return (
    <div className="door">
      <div>
        <h1 className="said">
          {title} <em>{second}</em>
        </h1>
        <p className="mb-7 mt-4 text-fg-secondary">{lead}</p>
        {children}
      </div>
      <div className="door-record" aria-hidden="true" />
    </div>
  );
}
