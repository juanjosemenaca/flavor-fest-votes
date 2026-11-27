import { Fragment, type ReactNode } from "react";

type BasesBodyProps = {
  body: string;
  mapSlot?: ReactNode;
};

function renderInline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <strong key={`b-${key++}`} className="font-bold text-foreground">
        {match[1]}
      </strong>
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Lightweight markdown: ## headings, - lists, **bold**, {{mapa}} placeholder. */
export default function BasesBody({ body, mapSlot }: BasesBodyProps) {
  const blocks = body.replace(/\r\n/g, "\n").split(/\n{2,}/);

  return (
    <div className="space-y-6 text-sm sm:text-base text-muted-foreground leading-relaxed">
      {blocks.map((raw, i) => {
        const block = raw.trim();
        if (!block) return null;

        if (block === "{{mapa}}") {
          return <Fragment key={`map-${i}`}>{mapSlot}</Fragment>;
        }

        if (block.startsWith("## ")) {
          const title = block.slice(3).trim();
          const rest = block.includes("\n") ? block.slice(block.indexOf("\n") + 1).trim() : "";
          return (
            <section key={`h-${i}`} className="space-y-3">
              <h2 className="text-xl font-serif font-bold text-primary border-b border-border pb-2 text-foreground">
                {title}
              </h2>
              {rest ? (
                <div className="whitespace-pre-line">{renderInline(rest)}</div>
              ) : null}
            </section>
          );
        }

        const lines = block.split("\n");
        const isList = lines.every((l) => l.trim() === "" || l.trim().startsWith("- "));
        if (isList) {
          return (
            <ul key={`ul-${i}`} className="list-disc space-y-2 pl-5 marker:text-muted-foreground">
              {lines
                .map((l) => l.trim())
                .filter((l) => l.startsWith("- "))
                .map((l, j) => (
                  <li key={`li-${i}-${j}`}>{renderInline(l.slice(2))}</li>
                ))}
            </ul>
          );
        }

        return (
          <p key={`p-${i}`} className="whitespace-pre-line">
            {renderInline(block)}
          </p>
        );
      })}
    </div>
  );
}
