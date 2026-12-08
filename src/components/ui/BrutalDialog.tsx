"use client";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { popIn } from "@/lib/gsapAnimations";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** "any" = click backdrop / Esc closes; "closerequest" = Esc only; "none" = buttons only. */
  closedBy?: "any" | "closerequest" | "none";
  className?: string;
  children: ReactNode;
}

/** Native modal <dialog>: browser handles focus trap, inert page, Esc and focus return. */
export function BrutalDialog({ open, onClose, title, closedBy = "closerequest", className = "", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.scrollTop = 0; // autofocus on a bottom button would otherwise scroll past the top on small screens
      popIn(d);
    } else if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // `close` alone is not enough: some Chrome builds (seen on 156) never fire it, while `toggle` always does.
    // onClose handlers only set state to closed, so running on both is harmless.
    const handleClose = () => onCloseRef.current();
    const handleToggle = (e: Event) => { if ((e as ToggleEvent).newState === "closed") onCloseRef.current(); };
    const handleCancel = (e: Event) => { if (closedBy === "none") e.preventDefault(); };
    d.addEventListener("close", handleClose);
    d.addEventListener("toggle", handleToggle);
    d.addEventListener("cancel", handleCancel);
    // Light-dismiss fallback where <dialog closedby> is unsupported (Safari).
    let outsideDown = false;
    const outside = (e: PointerEvent) => {
      const r = d.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const down = (e: PointerEvent) => { outsideDown = outside(e); };
    const up = (e: PointerEvent) => { if (outsideDown && outside(e)) d.close(); };
    const needsFallback = closedBy === "any" && !("closedBy" in HTMLDialogElement.prototype);
    if (needsFallback) {
      d.addEventListener("pointerdown", down);
      d.addEventListener("pointerup", up);
    }
    return () => {
      d.removeEventListener("close", handleClose);
      d.removeEventListener("toggle", handleToggle);
      d.removeEventListener("cancel", handleCancel);
      d.removeEventListener("pointerdown", down);
      d.removeEventListener("pointerup", up);
    };
  }, [closedBy]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      {...({ closedby: closedBy } as Record<string, string>)}
      className={`brutal m-auto max-h-[92dvh] w-[min(92vw,560px)] overflow-y-auto p-0 text-ink ${className}`}
    >
      <h1 id={titleId} className="border-b-[3px] border-edge bg-accent px-5 py-3 font-display text-xl uppercase tracking-tight text-on-accent">
        {title}
      </h1>
      <div className="p-5">{open && children}</div>
    </dialog>
  );
}
