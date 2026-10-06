"use client";

import { cn } from "@/bo/lib/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  panelRef?: React.RefObject<HTMLDivElement | null>;
  id?: string;
  footer?: React.ReactNode;
  widthClass?: string;
};

export function BoDrawerOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <div
      className={cn("drawer-overlay", open && "open")}
      onClick={onClose}
      aria-hidden={!open}
    />
  );
}

export default function BoDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  panelRef,
  id,
  footer,
  widthClass,
}: Props) {
  if (!open) return null;

  return (
    <>
      <BoDrawerOverlay open={open} onClose={onClose} />
      <div
        ref={panelRef}
        id={id}
        className={cn("drawer open", widthClass)}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id ? `${id}-title` : undefined}
      >
        <div className="drawer-head">
          <div>
            <h2 id={id ? `${id}-title` : undefined}>{title}</h2>
            {subtitle ? <div className="sub">{subtitle}</div> : null}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="drawer-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </>
  );
}
