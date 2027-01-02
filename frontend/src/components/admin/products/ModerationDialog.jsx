import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CircleCheck,
  CircleX,
  X,
} from "lucide-react";

export default function ModerationDialog({
  action,
  product,
  busy,
  error,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null);

  const [reason, setReason] =
    useState("");

  const rejecting =
    action === "reject";

  const validReason =
    reason.trim().length >= 10 &&
    reason.trim().length <= 1000;

  const canConfirm =
    !busy &&
    (!rejecting || validReason);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => dialog.close();
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!canConfirm) return;

    onConfirm(reason.trim());
  };

  return (
    <dialog
      ref={dialogRef}
      className="am-dialog"
      aria-labelledby="am-dialog-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!busy) onClose();
      }}
    >
      <form
        className="am-dialog-content"
        onSubmit={handleSubmit}
      >
        <div className="am-dialog-header">
          {rejecting ? (
            <CircleX
              size={32}
              className="am-danger-text"
            />
          ) : (
            <CircleCheck
              size={32}
              className="am-success-text"
            />
          )}

          <button
            type="button"
            className="am-icon-button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close dialog"
          >
            <X size={22} />
          </button>
        </div>

        <h2 id="am-dialog-title">
          {rejecting
            ? "Reject Product?"
            : "Approve Product?"}
        </h2>

        <strong>{product.name}</strong>

        <p>
          {rejecting
            ? "Explain what the seller must correct before resubmitting."
            : "This product will be approved and become eligible for the public catalog."}
        </p>

        {rejecting && (
          <div className="am-field">
            <label htmlFor="am-reason">
              Rejection reason *
            </label>

            <textarea
              id="am-reason"
              rows={5}
              value={reason}
              minLength={10}
              maxLength={1000}
              required
              disabled={busy}
              placeholder="Describe the issues that need correction..."
              onChange={(event) =>
                setReason(
                  event.target.value
                )
              }
            />

            <div className="am-counter">
              <small>
                Minimum 10 characters
              </small>

              <small>
                {reason.length}/1000
              </small>
            </div>
          </div>
        )}

        {error && (
          <div
            className="am-error"
            role="alert"
          >
            {error}
          </div>
        )}

        <div className="am-dialog-actions">
          <button
            type="button"
            className="am-button am-outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={
              `am-button ${
                rejecting
                  ? "am-danger-solid"
                  : "am-primary"
              }`
            }
            disabled={!canConfirm}
          >
            {busy
              ? "Processing..."
              : rejecting
                ? "Confirm Rejection"
                : "Confirm Approval"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
