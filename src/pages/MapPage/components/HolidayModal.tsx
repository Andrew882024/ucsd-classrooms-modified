import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "./shared/CloseIcon";

type HolidayModalProps = {
  holiday?: string;
};

export function HolidayModal({ holiday }: HolidayModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [dismissedHoliday, setDismissedHoliday] = useState<string | null>(null);
  const open = !!holiday && dismissedHoliday !== holiday;

  useEffect(() => {
    if (open && !ref.current?.open) {
      ref.current?.showModal();
    } else if (!open && ref.current?.open) {
      ref.current.close("force-closed");
    }
  }, [open]);

  useEffect(() => {
    if (!holiday) {
      setDismissedHoliday(null);
    }
  }, [holiday]);

  return (
    <dialog
      className="modal"
      ref={ref}
      aria-labelledby="holiday-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          event.currentTarget.close("shaded-area");
        }
      }}
      onClose={(event) => {
        if (event.currentTarget.returnValue !== "force-closed") {
          setDismissedHoliday(holiday ?? null);
        }
      }}
    >
      <form method="dialog" className="modal-body holiday-modal-body">
        <header className="modal-header">
          <h1 id="holiday-modal-title">Campus holiday</h1>
          <button
            className="close icon-btn"
            type="submit"
            value="close-btn"
            aria-label="Close holiday notice"
          >
            <CloseIcon />
          </button>
        </header>
        <div className="holiday-modal-content">
          <p>UCSD is closed today for a campus holiday.</p>
          <p>
            Classroom schedule and availability information may not reflect
            holiday operations.
          </p>
          <button className="holiday-modal-button" type="submit" value="got-it">
            Got it
          </button>
        </div>
      </form>
    </dialog>
  );
}
