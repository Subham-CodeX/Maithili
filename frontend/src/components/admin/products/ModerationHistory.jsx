import {
  useEffect,
  useState,
} from "react";

import {
  CircleCheck,
  CircleX,
  History,
} from "lucide-react";

import {
  getModerationHistory,
  getModerationError,
} from "../../../services/adminProductService";

const PAGE_SIZE = 10;

export default function ModerationHistory({
  productId,
}) {
  const [history, setHistory] =
    useState([]);

  const [page, setPage] =
    useState(1);

  const [pagination, setPagination] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");

  const [revision, setRevision] =
    useState(0);

  useEffect(() => {
    const controller =
      new AbortController();

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const result =
          await getModerationHistory(
            productId,
            {
              page,
              limit: PAGE_SIZE,
            },
            controller.signal
          );

        if (controller.signal.aborted) {
          return;
        }

        setHistory(result.history);
        setPagination(
          result.pagination
        );
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            getModerationError(
              requestError
            )
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    load();

    return () => controller.abort();
  }, [productId, page, revision]);

  return (
    <section className="am-card">
      <div className="am-section-heading">
        <History size={22} />

        <h2>Moderation History</h2>
      </div>

      {loading ? (
        <div
          className="am-empty"
          role="status"
        >
          Loading review history...
        </div>
      ) : error ? (
        <div className="am-error">
          <p>{error}</p>

          <button
            type="button"
            className="am-button am-outline"
            onClick={() =>
              setRevision(
                (value) => value + 1
              )
            }
          >
            Retry
          </button>
        </div>
      ) : history.length ? (
        <>
          <div className="am-timeline">
            {history.map((entry) => {
              const approved =
                entry.action === "approved";

              const Icon = approved
                ? CircleCheck
                : CircleX;

              return (
                <article
                  key={entry._id}
                  className="am-history-item"
                >
                  <div
                    className={
                      `am-history-icon ${
                        approved
                          ? "am-success-text"
                          : "am-danger-text"
                      }`
                    }
                  >
                    <Icon size={23} />
                  </div>

                  <div className="am-history-content">
                    <strong>
                      {approved
                        ? "Product approved"
                        : "Product rejected"}
                    </strong>

                    <small>
                      {entry.admin?.name ||
                        "Administrator"}
                      {" · "}
                      {new Date(
                        entry.createdAt
                      ).toLocaleString(
                        "en-IN"
                      )}
                    </small>

                    {entry.reason && (
                      <p className="am-history-reason">
                        {entry.reason}
                      </p>
                    )}

                    <small>
                      Review version:{" "}
                      {entry.productVersion}
                    </small>

                    <small>
                      {entry.previousStatus}
                      {" → "}
                      {entry.newStatus}
                    </small>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="am-pagination">
            <button
              type="button"
              className="am-button am-outline"
              disabled={page <= 1}
              onClick={() =>
                setPage(
                  (value) => value - 1
                )
              }
            >
              Previous
            </button>

            <span>
              Page {page} of{" "}
              {pagination?.totalPages || 1}
            </span>

            <button
              type="button"
              className="am-button am-outline"
              disabled={
                page >=
                (pagination?.totalPages || 1)
              }
              onClick={() =>
                setPage(
                  (value) => value + 1
                )
              }
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <div className="am-empty">
          No moderation decisions yet.
        </div>
      )}
    </section>
  );
}
