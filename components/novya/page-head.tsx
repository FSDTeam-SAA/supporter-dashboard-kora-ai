"use client";
import type { ReactNode } from "react";
import { PlusMenu } from "./kora";
import { useTopbarHeading } from "./fit";

/** Page heading used on every screen: eyebrow, title, description, optional scope chip and the "+" menu. */
export function PageHead({
  eyebrow,
  title,
  description,
  chip,
  actions,
  onCreate,
  createLabel,
  plus = true,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  chip?: ReactNode;
  actions?: ReactNode;
  onCreate?: () => void;
  createLabel?: string;
  plus?: boolean;
}) {
  // Desktop: title, actions and scope chip move to the top bar (the bar already has its own "+" menu).
  const moved = useTopbarHeading({ title, actions: actions || chip ? <>{actions}{chip && <span className="nv-scope-chip">{chip}</span>}</> : null });
  if (moved) return moved;
  return (
    <div className="nv-page-head">
      <div>
        {eyebrow && <div className="nv-eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="nv-page-head-side">
        <div className="nv-page-head-actions">
          {actions}
          {plus && <PlusMenu onCreate={onCreate} createLabel={createLabel} />}
        </div>
        {chip && <span className="nv-scope-chip">{chip}</span>}
      </div>
    </div>
  );
}
