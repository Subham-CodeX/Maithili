import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  RefreshCw,
  Search,
  ArrowLeft,
} from "lucide-react";

import ModerationStats
  from "../../components/admin/products/ModerationStats";

import ModerationTable
  from "../../components/admin/products/ModerationTable";

import ProductReview
  from "../../components/admin/products/ProductReview";

import ModerationDialog
  from "../../components/admin/products/ModerationDialog";

import {
  getModerationStats,
  getModerationProducts,
  getModerationProduct,
  approveProduct,
  rejectProduct,
  getModerationError,
} from "../../services/adminProductService";

import "../../styles/product-moderation.css";

const PAGE_SIZE = 10;

const filters = [
  {
    value: "pending",
    label: "Pending",
  },
  {
    value: "approved",
    label: "Approved",
  },
  {
    value: "rejected",
    label: "Rejected",
  },
  {
    value: "all",
    label: "All submissions",
  },
];

export default function ProductModeration() {
  const [stats, setStats] =
    useState(null);

  const [statsLoading, setStatsLoading] =
    useState(true);

  const [statsError, setStatsError] =
    useState("");

  const [products, setProducts] =
    useState([]);

  const [pagination, setPagination] =
    useState(null);

  const [status, setStatus] =
    useState("pending");

  const [search, setSearch] =
    useState("");

  const [sort, setSort] =
    useState("newest");

  const [page, setPage] =
    useState(1);

  const [loading, setLoading] =
    useState(true);

  const [listError, setListError] =
    useState("");

  const [revision, setRevision] =
    useState(0);

  const [selectedId, setSelectedId] =
    useState(null);

  const [detail, setDetail] =
    useState(null);

  const [detailLoading, setDetailLoading] =
    useState(false);

  const [detailError, setDetailError] =
    useState("");

  const [detailRevision, setDetailRevision] =
    useState(0);

  const [action, setAction] =
    useState(null);

  const [actionError, setActionError] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [stale, setStale] =
    useState(false);

  const [message, setMessage] =
    useState("");

  const mutationRef = useRef(false);

  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Moderation statistics.

  useEffect(() => {
    const controller =
      new AbortController();

    const load = async () => {
      setStatsLoading(true);
      setStatsError("");

      try {
        const result =
          await getModerationStats(
            controller.signal
          );

        if (!controller.signal.aborted) {
          setStats(result);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setStatsError(
            getModerationError(error)
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setStatsLoading(false);
        }
      }
    };

    load();

    return () => controller.abort();
  }, [revision]);

  // Paginated moderation queue.

  useEffect(() => {
    const controller =
      new AbortController();

    const timer = setTimeout(
      async () => {
        setLoading(true);
        setListError("");

        try {
          const result =
            await getModerationProducts(
              {
                status,
                search: search.trim(),
                sort,
                page,
                limit: PAGE_SIZE,
              },
              controller.signal
            );

          if (controller.signal.aborted) {
            return;
          }

          const lastPage = Math.max(
            1,
            result.pagination.totalPages
          );

          if (page > lastPage) {
            setPage(lastPage);
            return;
          }

          setProducts(result.products);

          setPagination(
            result.pagination
          );
        } catch (error) {
          if (!controller.signal.aborted) {
            setProducts([]);

            setListError(
              getModerationError(error)
            );
          }
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      },
      300
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    status,
    search,
    sort,
    page,
    revision,
  ]);

  // Selected product review.

  useEffect(() => {
    if (!selectedId) return;

    const controller =
      new AbortController();

    const load = async () => {
      setDetailLoading(true);
      setDetailError("");

      try {
        const result =
          await getModerationProduct(
            selectedId,
            controller.signal
          );

        if (controller.signal.aborted) {
          return;
        }

        setDetail(result);
        setStale(false);
      } catch (error) {
        if (!controller.signal.aborted) {
          setDetailError(
            getModerationError(error)
          );

          setStale(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      }
    };

    load();

    return () => controller.abort();
  }, [selectedId, detailRevision]);

  const refreshList = () => {
    setLoading(true);
    setStatsLoading(true);

    setRevision(
      (value) => value + 1
    );
  };

  const changeFilter = (value) => {
    if (status === value) return;

    setStatus(value);
    setPage(1);
    setLoading(true);
  };

  const openReview = (productId) => {
    if (mutationRef.current) return;

    setSelectedId(productId);
    setDetail(null);
    setDetailLoading(true);
    setDetailError("");
    setAction(null);
    setActionError("");
    setMessage("");
    setStale(false);
  };

  const closeReview = () => {
    if (mutationRef.current) return;

    setSelectedId(null);
    setDetail(null);
    setDetailError("");
    setDetailLoading(false);
    setAction(null);
    setActionError("");
    setStale(false);

    refreshList();
  };

  const refreshDetail = () => {
    if (mutationRef.current) return;

    setAction(null);
    setActionError("");
    setDetailLoading(true);
    setStale(true);

    setDetailRevision(
      (value) => value + 1
    );

    refreshList();
  };

  const openDecision = (nextAction) => {
    if (
      mutationRef.current ||
      stale ||
      detailLoading ||
      !detail?.canReview ||
      detail.product.status !== "pending"
    ) {
      return;
    }

    setActionError("");
    setMessage("");
    setAction(nextAction);
  };

  const closeDecision = () => {
    if (mutationRef.current) return;

    setAction(null);
    setActionError("");
  };

  const handleDecision = async (
    reason
  ) => {
    if (
      mutationRef.current ||
      !action ||
      !detail?.canReview ||
      stale ||
      detailLoading
    ) {
      return;
    }

    const productId =
      detail.product._id;

    const version =
      detail.expectedVersion;

    if (!Number.isSafeInteger(version)) {
      setActionError(
        "Invalid review version. Refresh the product."
      );

      return;
    }

    if (
      action === "reject" &&
      (
        reason.length < 10 ||
        reason.length > 1000
      )
    ) {
      setActionError(
        "Rejection reason must contain 10 to 1000 characters."
      );

      return;
    }

    mutationRef.current = true;

    setBusy(true);
    setActionError("");

    try {
      if (action === "approve") {
        await approveProduct(
          productId,
          version
        );
      } else {
        await rejectProduct(
          productId,
          version,
          reason
        );
      }

      if (!mountedRef.current) return;

      setMessage(
        action === "approve"
          ? "Product approved successfully."
          : "Product rejected successfully."
      );

      setAction(null);
      setStale(true);
      setDetailLoading(true);

      setDetailRevision(
        (value) => value + 1
      );

      refreshList();
    } catch (error) {
      if (!mountedRef.current) return;

      const statusCode =
        error.response?.status;

      const uncertainResult =
        !error.response ||
        statusCode >= 500 ||
        statusCode === 409;

      if (uncertainResult) {
        setAction(null);
        setStale(true);

        setDetailError(
          getModerationError(error)
        );
      } else {
        setActionError(
          getModerationError(error)
        );
      }
    } finally {
      mutationRef.current = false;

      if (mountedRef.current) {
        setBusy(false);
      }
    }
  };

  if (selectedId) {
    return (
      <section className="am-page">
        {message && (
          <div
            className="am-success"
            role="status"
          >
            {message}
          </div>
        )}

        {detailError && (
          <div
            className="am-error"
            role="alert"
          >
            <p>{detailError}</p>

            <button
              type="button"
              className="am-button am-outline"
              onClick={refreshDetail}
              disabled={busy}
            >
              Refresh product
            </button>
          </div>
        )}

        {detailLoading ? (
          <div className="am-card">
            <button
              type="button"
              className="am-button am-outline"
              onClick={closeReview}
            >
              <ArrowLeft size={18} />
              Back
            </button>

            <div
              className="am-empty"
              role="status"
            >
              <div className="am-spinner" />

              Loading product details...
            </div>
          </div>
        ) : detail ? (
          <ProductReview
            key={detail.product._id}
            detail={detail}
            busy={busy}
            stale={stale}
            revision={detailRevision}
            onBack={closeReview}
            onRefresh={refreshDetail}
            onDecision={openDecision}
          />
        ) : (
          <button
            type="button"
            className="am-button am-outline"
            onClick={closeReview}
          >
            <ArrowLeft size={18} />
            Back to submissions
          </button>
        )}

        {action && detail && (
          <ModerationDialog
            key={`${detail.product._id}-${action}`}
            action={action}
            product={detail.product}
            busy={busy}
            error={actionError}
            onConfirm={handleDecision}
            onClose={closeDecision}
          />
        )}
      </section>
    );
  }

  return (
    <section className="am-page">
      <header className="am-heading">
        <div>
          <span className="am-eyebrow">
            MAITHILI ADMINISTRATION
          </span>

          <h1>Product Moderation</h1>

          <p>
            Review seller submissions
            and maintain marketplace quality.
          </p>
        </div>

        <button
          type="button"
          className="am-button am-outline"
          onClick={refreshList}
          disabled={loading}
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </header>

      {message && (
        <div
          className="am-success"
          role="status"
        >
          {message}
        </div>
      )}

      {statsError && (
        <div
          className="am-error"
          role="alert"
        >
          Statistics: {statsError}
        </div>
      )}

      <ModerationStats
        stats={stats}
        loading={statsLoading}
        status={status}
        onFilter={changeFilter}
      />

      <section className="am-card am-list-card">
        <div className="am-toolbar">
          <div className="am-search">
            <Search size={19} />

            <input
              type="search"
              aria-label="Search products"
              placeholder="Search product name or brand..."
              maxLength={100}
              value={search}
              onChange={(event) => {
                setSearch(
                  event.target.value
                );

                setPage(1);
                setLoading(true);
              }}
            />
          </div>

          <select
            aria-label="Sort submissions"
            value={sort}
            onChange={(event) => {
              setSort(
                event.target.value
              );

              setPage(1);
              setLoading(true);
            }}
          >
            <option value="newest">
              Newest submissions
            </option>

            <option value="oldest">
              Oldest submissions
            </option>

            <option value="recently-reviewed">
              Recently reviewed
            </option>
          </select>
        </div>

        <div className="am-tabs">
          {filters.map((filter) => (
            <button
              type="button"
              key={filter.value}
              className={
                status === filter.value
                  ? "am-tab-active"
                  : ""
              }
              aria-pressed={
                status === filter.value
              }
              onClick={() =>
                changeFilter(
                  filter.value
                )
              }
            >
              {filter.label}
            </button>
          ))}
        </div>

        {listError ? (
          <div
            className="am-error"
            role="alert"
          >
            <p>{listError}</p>

            <button
              type="button"
              className="am-button am-outline"
              onClick={refreshList}
            >
              Retry
            </button>
          </div>
        ) : (
          <ModerationTable
            products={products}
            loading={loading}
            onReview={openReview}
          />
        )}

        {!loading && !listError && (
          <div className="am-pagination">
            <span>
              {pagination?.total || 0}{" "}
              products
            </span>

            <div>
              <button
                type="button"
                className="am-button am-outline"
                disabled={page <= 1}
                onClick={() => {
                  setPage(
                    (value) => value - 1
                  );

                  setLoading(true);
                }}
              >
                Previous
              </button>

              <span>
                {page} /{" "}
                {pagination?.totalPages || 1}
              </span>

              <button
                type="button"
                className="am-button am-outline"
                disabled={
                  page >=
                  (pagination?.totalPages || 1)
                }
                onClick={() => {
                  setPage(
                    (value) => value + 1
                  );

                  setLoading(true);
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </section>
  );
}
