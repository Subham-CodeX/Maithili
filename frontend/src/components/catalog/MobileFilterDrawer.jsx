import {
  useEffect,
  useRef,
} from "react";

import {
  X,
} from "lucide-react";

export default function MobileFilterDrawer({
  open,
  onClose,
  children,
}) {
  const dialogRef =
    useRef(null);

  useEffect(() => {
    const dialog =
      dialogRef.current;

    if (!dialog || !open) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    const mediaQuery =
      window.matchMedia(
        "(min-width: 1024px)"
      );

    const handleResize = (
      event
    ) => {
      if (event.matches) {
        onClose();
      }
    };

    mediaQuery.addEventListener(
      "change",
      handleResize
    );

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow =
        previousOverflow;

      mediaQuery.removeEventListener(
        "change",
        handleResize
      );
    };
  }, [
    open,
    onClose,
  ]);

  if (!open) {
    return null;
  }

  return (
    <dialog
      ref={dialogRef}
      className="pc-mobile-drawer"
      aria-labelledby="pc-mobile-filter-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      <div className="pc-drawer-content">
        <header className="pc-drawer-header">
          <h2 id="pc-mobile-filter-title">
            Refine Your Search
          </h2>

          <button
            type="button"
            aria-label="Close filters"
            onClick={onClose}
          >
            <X size={24} />
          </button>
        </header>

        <div className="pc-drawer-body">
          {children}
        </div>

        <footer className="pc-drawer-footer">
          <button
            type="button"
            className="pc-primary-button"
            onClick={onClose}
          >
            View Results
          </button>
        </footer>
      </div>
    </dialog>
  );
}
