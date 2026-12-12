import { pad2 } from "./copy";

/** A section title in the serif with its last word in italic red. */
export function Title({ id, text, as: Tag = "h2", className = "" }: { id?: string; text: string; as?: "h1" | "h2"; className?: string }) {
  const words = text.trim().split(/\s+/);
  const last = words.pop() ?? "";
  return (
    <Tag id={id} className={`m-title ${className}`} data-reveal="rise">
      {words.length ? `${words.join(" ")} ` : null}
      <em>{last}</em>
    </Tag>
  );
}

/**
 * A section's opening, after the reference site's: a small spaced label with its number between two short rules, the
 * title in the serif, a red brush rule drawing in, one line of introduction. Centred or left.
 */
export function SectionHead({ no, label, id, title, sub, center = false }: { no: number; label: string; id: string; title: string; sub?: string; center?: boolean }) {
  return (
    <header className="m-head" data-center={center || undefined}>
      <p className="m-label" data-reveal="rise">
        <span className="num">{pad2(no)}</span>
        <span>{label}</span>
      </p>
      <Title id={id} text={title} />
      <span className="m-rule" data-reveal="draw" aria-hidden="true" />
      {sub ? (
        <p className="m-sub" data-reveal="rise" style={{ "--i": 1 } as React.CSSProperties}>
          {sub}
        </p>
      ) : null}
    </header>
  );
}
