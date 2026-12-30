import { RiMailSendLine } from "@remixicon/react";

interface InvitationEmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function InvitationEmptyState({
  title,
  description,
  action,
}: InvitationEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <RiMailSendLine className="size-6" aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-heading text-base font-semibold text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
