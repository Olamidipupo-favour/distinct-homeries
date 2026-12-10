type Props = {
 icon?: React.ReactNode;
 title: string;
 description?: string;
 action?: React.ReactNode;
};

export function EmptyState({ icon, title, description, action }: Props) {
 return (
  <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
   {icon ? <div aria-hidden="true">{icon}</div> : null}
   <p className="text-sm font-semibold text-foreground">{title}</p>
   {description ? <p className="max-w-sm text-sm text-muted-foreground">{description}</p> : null}
   {action ? <div className="mt-2">{action}</div> : null}
  </div>
 );
}
