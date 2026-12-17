/** The heading of every page: what this is, and one line on what to do here. */
export function CasMasthead({
  eyebrow,
  title,
  subtitle,
  identity,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Class / roll number style facts, read from real records. */
  identity?: { label: string; value: string }[];
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col items-start justify-between gap-4 md:flex-row">
      <div className="min-w-0">
        {eyebrow && <p className="cas-eyebrow">{eyebrow}</p>}
        <h1 className="cas-title">{title}</h1>
        {subtitle && <p className="cas-subtitle">{subtitle}</p>}
        {identity && identity.length > 0 && (
          <dl className="cas-identity">
            {identity.map((f) => (
              <div key={f.label} className="flex gap-2">
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
