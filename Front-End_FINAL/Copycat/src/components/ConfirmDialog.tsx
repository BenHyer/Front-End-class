import { useEffect, useRef, type KeyboardEvent } from "react";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm(): void;
  onCancel(): void;
};

// A small "are you sure?" popup for destructive actions.
// Keyboard: focus starts on Cancel (the safe choice), Tab stays inside
// the dialog, Escape cancels, and focus goes back to whatever opened it.
export default function ConfirmDialog({ open, title, message, confirmLabel, pending, onConfirm, onCancel }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => opener?.focus(); // runs when the dialog closes
  }, [open]);

  if (!open) return null;

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      onCancel();
      return;
    }
    if (e.key !== "Tab") return;
    // Keep Tab inside the dialog: wrap from the last button to the first.
    const buttons = [...dialogRef.current!.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
    const first = buttons[0];
    const last = buttons[buttons.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        onKeyDown={handleKeyDown}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-4 rounded-2xl bg-slate-800 p-6"
      >
        <h2 id="confirm-title" className="text-xl font-bold">{title}</h2>
        <p id="confirm-message" className="text-slate-300">{message}</p>
        <div className="flex justify-end gap-2">
          <button ref={cancelRef} onClick={onCancel} className="rounded-xl px-4 py-2 text-slate-300 hover:bg-slate-700">Cancel</button>
          <button
            onClick={onConfirm}
            disabled={pending}
            className="rounded-xl bg-red-600 px-4 py-2 font-bold text-white disabled:opacity-50"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
