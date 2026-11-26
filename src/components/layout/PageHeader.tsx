export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-8">
      <div>
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white">{title}</h1>
        {subtitle && <p className="text-sm text-zinc-500 mt-3">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-4">{actions}</div>}
    </div>
  );
}
