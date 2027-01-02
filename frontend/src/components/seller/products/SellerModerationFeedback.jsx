import {
  useEffect,
  useState,
} from "react";

import {
  Clock,
  CircleCheck,
  CircleX,
  Circle,
  History,
  RefreshCw,
  Pencil,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  getSellerModerationHistory,
  getProductError,
} from "../../../services/sellerProductService";

import "../../../styles/seller-moderation.css";

const PAGE_SIZE = 10;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString(
        "en-IN"
      )
    : "—";

const statusContent = {
  draft: {
    title: "Product Draft",

    description:
      "Complete the product details, variants and images before submitting for review.",

    icon: Pencil,
  },

  pending: {
    title: "Awaiting Administrator Review",

    description:
      "Your product has been submitted successfully. Editing is locked until the administrator completes the review.",

    icon: Clock,
  },

  approved: {
    title: "Product Approved",

    description:
      "Your product has passed moderation and is eligible to appear in the buyer catalog.",

    icon: CircleCheck,
  },

  rejected: {
    title: "Changes Required",

    description:
      "Review the feedback below, correct your product and resubmit it for moderation.",

    icon: CircleX,
  },

  archived: {
    title: "Product Archived",

    description:
      "This product is currently archived.",

    icon: Circle,
  },
};

export default function SellerModerationFeedback({
  product,
  disabled = false,
  onRefresh,
  onCorrect,
}) {
  const [expanded, setExpanded] =
    useState(false);

  const [history, setHistory] =
    useState([]);

  const [page, setPage] =
    useState(1);

  const [pagination, setPagination] =
    useState(null);

  const [loading, setLoading] =
    useState(false);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  const [revision, setRevision] =
    useState(0);

  const productId = product._id;

  const productStatus = product.status;

  const reviewedAt = product.reviewedAt;

  const submittedAt = product.submittedAt;

  const content =
    statusContent[productStatus] ||
    statusContent.draft;

  const StatusIcon = content.icon;

  const submitted =
    Boolean(submittedAt);

  const reviewed =
    productStatus === "approved" ||
    productStatus === "rejected";

  useEffect(() => {
    if (!expanded) return;

    const controller =
      new AbortController();

    const load = async () => {
      setLoading(true);
      setError("");

      try {
        const result =
          await getSellerModerationHistory(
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
            getProductError(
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
  }, [
    productId,
    productStatus,
    reviewedAt,
    submittedAt,
    expanded,
    page,
    revision,
  ]);

  const refresh = async () => {
    if (refreshing || disabled) return;

    setRefreshing(true);

    try {
      await onRefresh();

      setRevision(
        (value) => value + 1
      );
    } finally {
      setRefreshing(false);
    }
  };

  const toggleHistory = () => {
    setExpanded(
      (value) => !value
    );

    if (!expanded) {
      setPage(1);

      setRevision(
        (value) => value + 1
      );
    }
  };

  return (
    <section
      className={
        `sm-panel sm-${productStatus}`
      }
    >
      <header className="sm-header">
        <div className="sm-heading">
          <StatusIcon size={27} />

          <div>
            <h3>{content.title}</h3>

            <p>
              {content.description}
            </p>
          </div>
        </div>

        <button
          type="button"
          className="sp-button secondary"
          disabled={
            disabled || refreshing
          }
          onClick={refresh}
        >
          <RefreshCw size={16} />

          {refreshing
            ? "Refreshing..."
            : "Refresh Status"}
        </button>
      </header>

      <div className="sm-progress">
        <div className="sm-progress-step complete">
          <CircleCheck size={25} />

          <strong>Draft</strong>

          <small>Product created</small>
        </div>

        <div
          className={
            `sm-progress-step ${
              submitted
                ? "complete"
                : ""
            }`
          }
        >
          {submitted ? (
            <CircleCheck size={25} />
          ) : (
            <Circle size={25} />
          )}

          <strong>Submitted</strong>

          <small>
            {submitted
              ? "Review requested"
              : "Not submitted"}
          </small>
        </div>

        <div
          className={
            `sm-progress-step ${
              productStatus === "approved"
                ? "complete"
                : productStatus === "rejected"
                  ? "failed"
                  : productStatus === "pending"
                    ? "current"
                    : ""
            }`
          }
        >
          {productStatus === "approved" ? (
            <CircleCheck size={25} />
          ) : productStatus === "rejected" ? (
            <CircleX size={25} />
          ) : productStatus === "pending" ? (
            <Clock size={25} />
          ) : (
            <Circle size={25} />
          )}

          <strong>Moderation</strong>

          <small>
            {reviewed
              ? "Review completed"
              : productStatus === "pending"
                ? "In progress"
                : "Waiting"}
          </small>
        </div>
      </div>

      <div className="sm-dates">
        <div>
          <span>Submitted at</span>

          <strong>
            {formatDate(submittedAt)}
          </strong>
        </div>

        <div>
          <span>Reviewed at</span>

          <strong>
            {formatDate(reviewedAt)}
          </strong>
        </div>

        {productStatus === "approved" && (
          <div>
            <span>Published at</span>

            <strong>
              {formatDate(
                product.publishedAt
              )}
            </strong>
          </div>
        )}
      </div>

      {productStatus === "rejected" && (
        <>
          <div
            className="sm-rejection"
            role="status"
          >
            <strong>
              Administrator Feedback
            </strong>

            <p>
              {product.rejectionReason ||
                "No rejection reason available."}
            </p>
          </div>

          <div className="sm-correction">
            <h4>
              How to resubmit your product
            </h4>

            <ol>
              <li>
                Read the administrator's
                feedback carefully.
              </li>

              <li>
                Correct the required
                product information.
              </li>

              <li>
                Update variants or
                product images if needed.
              </li>

              <li>
                Complete the review
                checklist and resubmit.
              </li>
            </ol>

            <button
              type="button"
              className="sp-button primary"
              disabled={disabled}
              onClick={onCorrect}
            >
              <Pencil size={16} />

              Correct Product
            </button>
          </div>
        </>
      )}

      <div className="sm-history">
        <button
          type="button"
          className="sm-history-toggle"
          aria-expanded={expanded}
          disabled={disabled}
          onClick={toggleHistory}
        >
          <History size={20} />

          <strong>
            Moderation History
          </strong>

          {expanded ? (
            <ChevronUp size={19} />
          ) : (
            <ChevronDown size={19} />
          )}
        </button>

        {expanded && (
          <div className="sm-history-body">
            {loading ? (
              <p role="status">
                Loading moderation history...
              </p>
            ) : error ? (
              <div className="sm-rejection">
                <p>{error}</p>

                <button
                  type="button"
                  className="sp-button secondary"
                  onClick={() =>
                    setRevision(
                      (value) => value + 1
                    )
                  }
                >
                  Retry
                </button>
              </div>
            ) : history.length === 0 ? (
              <p>
                No moderation decisions yet.
              </p>
            ) : (
              <>
                <div className="sm-timeline">
                  {history.map((entry) => {
                    const approved =
                      entry.action ===
                      "approved";

                    const Icon = approved
                      ? CircleCheck
                      : CircleX;

                    return (
                      <article
                        key={entry._id}
                        className="sm-history-item"
                      >
                        <Icon
                          size={24}
                          className={
                            approved
                              ? "sm-success-icon"
                              : "sm-error-icon"
                          }
                        />

                        <div>
                          <strong>
                            {approved
                              ? "Product Approved"
                              : "Product Rejected"}
                          </strong>

                          <small>
                            Maithili Administration
                          </small>

                          <small>
                            {formatDate(
                              entry.createdAt
                            )}
                          </small>

                          {entry.reason && (
                            <p>
                              {entry.reason}
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="sm-pagination">
                  <button
                    type="button"
                    className="sp-button secondary"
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
                    {pagination?.totalPages ||
                      1}
                  </span>

                  <button
                    type="button"
                    className="sp-button secondary"
                    disabled={
                      page >=
                      (
                        pagination?.totalPages ||
                        1
                      )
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
            )}
          </div>
        )}
      </div>
    </section>
  );
}
