import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import {
  Plus,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  CheckCircle2,
  Image,
  AlertCircle,
  Send,
} from "lucide-react";

import toast from "react-hot-toast";

import ProductStats from "../../components/seller/products/ProductStats";
import ProductTable from "../../components/seller/products/ProductTable";
import ProductForm from "../../components/seller/products/ProductForm";
import VariantManager from "../../components/seller/products/VariantManager";

import ProductMediaManager from "../../components/seller/products/ProductMediaManager";

import SellerModerationFeedback
  from "../../components/seller/products/SellerModerationFeedback";

import {
  getProductImages,
  hasValidGallery,
} from "../../utils/mediaValidation";

import {
  getSellerCatalog,
  getSellerProductStats,
  getSellerProducts,
  getSellerProduct,
  createSellerProduct,
  updateSellerProduct,
  deleteSellerProduct,
  submitSellerProduct,
  getProductError,
} from "../../services/sellerProductService";

import {
  PRODUCT_STATUSES,
  canEditProduct,
  canDeleteProduct,
  getStatusLabel,
  formatProductPrice,
} from "../../utils/productUtils";

import "../../styles/seller-products.css";

const PAGE_SIZE = 10;

export default function ProductManagement() {

  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] = useState("all");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] =
    useState({
      page: 1,
      totalPages: 1,
      total: 0,
    });

  const [loading, setLoading] = useState(true);

  const [statsLoading, setStatsLoading] =
    useState(true);

  const [catalogLoading, setCatalogLoading] =
    useState(true);

  const [listError, setListError] =
    useState("");

  const [statsError, setStatsError] =
    useState("");

  const [catalogError, setCatalogError] =
    useState("");

  const [reloadKey, setReloadKey] =
    useState(0);


  const [view, setView] = useState("list");
  const [step, setStep] = useState(1);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] =
    useState("");

  const [busy, setBusy] = useState(false);
  const [mediaBusy, setMediaBusy] =
  useState(false);
  const detailController = useRef(null);
  const product = detail?.product || null;
  const variants = detail?.variants || [];

  const editable =
    !product || canEditProduct(product);

  const refreshList = useCallback(() => {
    setReloadKey((previous) => previous + 1);
  }, []);


  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);


  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const load = async () => {
      setLoading(true);
      setListError("");

      try {
        const result = await getSellerProducts(
          {
            page,
            limit: PAGE_SIZE,
            status,
            search: debouncedSearch,
          },
          controller.signal
        );

        if (!active) return;

        if (
          page > result.pagination.totalPages
        ) {
          setPage(
            result.pagination.totalPages
          );
          return;
        }

        setProducts(result.items);

        setPagination(result.pagination);
      } catch (error) {
        if (!active) return;

        setListError(getProductError(error));

        setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    page,
    status,
    debouncedSearch,
    reloadKey,
  ]);


  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const load = async () => {
      setStatsLoading(true);
      setStatsError("");

      try {
        const result =
          await getSellerProductStats(
            controller.signal
          );

        if (active) setStats(result);
      } catch (error) {
        if (active) {
          setStatsError(
            getProductError(error)
          );
        }
      } finally {
        if (active) setStatsLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);


  useEffect(() => {
    const controller = new AbortController();

    let active = true;

    const load = async () => {
      setCatalogLoading(true);
      setCatalogError("");

      try {
        const result = await getSellerCatalog(
          controller.signal
        );

        if (active) setCatalog(result);
      } catch (error) {
        if (active) {
          setCatalogError(
            getProductError(error)
          );
        }
      } finally {
        if (active) setCatalogLoading(false);
      }
    };

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  useEffect(() => {
    return () => {
      detailController.current?.abort();
    };
  }, []);


  const loadDetail = async (id) => {
    detailController.current?.abort();

    const controller = new AbortController();

    detailController.current = controller;

    setDetailError("");

    try {
      const result = await getSellerProduct(
        id,
        controller.signal
      );

      if (!controller.signal.aborted) {
        setDetail(result);
      }

      return result;
    } catch (error) {
      if (!controller.signal.aborted) {
        setDetailError(
          getProductError(error)
        );
      }

      return null;
    }
  };

  const openProduct = async (id) => {
    if (busy) return;

    setBusy(true);

    try {
      const result = await loadDetail(id);

      if (result) {
        setStep(1);
        setView("editor");
      } else {
        toast.error(
          "Unable to load product details."
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const openCreate = () => {
    if (busy || catalogLoading) return;

    setDetail(null);
    setDetailError("");
    setStep(1);
    setView("editor");
  };

  const closeEditor = () => {
    if (mediaBusy) return;
    detailController.current?.abort();

    setDetail(null);
    setDetailError("");
    setStep(1);
    setView("list");

    refreshList();
  };


  const saveProduct = async (payload) => {
    if (busy) return;

    setBusy(true);

    try {
      const saved = product
        ? await updateSellerProduct(
            product._id,
            payload
          )
        : await createSellerProduct(payload);


      setDetail((previous) => ({
        product: saved,

        variants: previous?.variants || [],

        summary: previous?.summary || null,
      }));

      toast.success(
        product
          ? "Product updated successfully"
          : "Draft product created"
      );

      const result = await loadDetail(saved._id);

      refreshList();

      if (result) {
        setStep(2);
      }
    } finally {
      setBusy(false);
    }
  };


  const removeProduct = async (item) => {
    if (
      busy ||
      !canDeleteProduct(item)
    ) {
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete "${item.name}"?`
    );

    if (!confirmed) return;

    setBusy(true);

    try {
      await deleteSellerProduct(item._id);

      toast.success("Product deleted");

      refreshList();
    } catch (error) {
      toast.error(getProductError(error));
    } finally {
      setBusy(false);
    }
  };

  const refreshProduct = async () => {
    if (!product?._id) return;

    await loadDetail(product._id);

    refreshList();
  };

  const hasActiveVariant = variants.some(
    (variant) => variant.isActive
  );

  const hasDefaultVariant = variants.some(
    (variant) =>
      variant.isActive &&
      variant.isDefault
  );

  const galleryImages =
  getProductImages(
    product?.media || []
  );

  const hasMedia =
    galleryImages.length > 0;

  const hasPrimaryImage =
    galleryImages.filter(
      (image) => image.isPrimary
    ).length === 1;

  const hasSecureGallery =
    hasValidGallery(
      product?.media || []
    );

  const categoryActive =
    catalog?.categories?.some(
      (item) =>
        item._id ===
        (product?.category?._id ||
          product?.category)
    ) || false;

  const subcategoryActive =
    catalog?.subcategories?.some(
      (item) =>
        item._id ===
        (product?.subcategory?._id ||
          product?.subcategory) &&
        item.category ===
          (product?.category?._id ||
            product?.category)
    ) || false;

  const readiness = [
    {
      label: "Product details saved",
      passed: Boolean(product?._id),
    },
    {
      label: "Active category and subcategory",
      passed:
        categoryActive &&
        subcategoryActive,
    },
    {
      label: "At least one active variant",
      passed: hasActiveVariant,
    },
    {
      label: "Active default variant",
      passed: hasDefaultVariant,
    },
    {
      label: "At least one product image",
      passed: hasMedia,
    },
    {
      label: "Primary product image selected",
      passed: hasPrimaryImage,
    },
    {
      label: "Valid optimized product gallery",
      passed: hasSecureGallery,
    },
  ];

  const canSubmit =
    Boolean(product?._id) &&
    canEditProduct(product) &&
    readiness.every((item) => item.passed) &&
    !detailError &&
    !catalogLoading &&
    !catalogError &&
    !mediaBusy;

  const handleSubmit = async () => {
    if (busy || !canSubmit) return;

    const isResubmission =
      product.status === "rejected";

    const confirmed = window.confirm(
      isResubmission
        ? "Resubmit this corrected product for admin review? Editing will be locked until the next moderation decision."
        : "Submit this product for admin review? Editing will be locked while it is pending."
    );

    if (!confirmed) return;

    setBusy(true);

    try {
      await submitSellerProduct(product._id);

      toast.success(
       isResubmission
          ? "Product resubmitted successfully"
          : "Product submitted for review"
      );

      closeEditor();
    } catch (error) {
      toast.error(getProductError(error));
    } finally {
      setBusy(false);
    }
  };


  if (view === "editor") {
    return (
      <main className="sp-page">
        <div className="sp-page-header">
          <div>
            <h1>
              {product
                ? editable
                  ? "Edit Product"
                  : "Product Details"
                : "Add New Product"}
            </h1>

            <p>
              {product?.name ||
                "Create a new Maithili product"}
            </p>
          </div>

          <button
            type="button"
            className="sp-button secondary"
            disabled={busy || mediaBusy}
            onClick={closeEditor}
          >
            <ArrowLeft size={17} />
            Back to Products
          </button>
        </div>

        {product && (
          <>
            <div className="sp-editor-status">
              <span
                className={`sp-status ${product.status}`}
              >
                {getStatusLabel(product.status)}
              </span>

              {!editable && (
                <p>
                  This product is read-only
                  in its current status.
                </p>
              )}
            </div>

            <SellerModerationFeedback
              key={product._id}
              product={product}
              disabled={busy || mediaBusy}
              onRefresh={refreshProduct}
              onCorrect={() => setStep(1)}
            />
          </>
        )}

        <div className="sp-stepper">
          {[
            "Product Details",
            "Variants & Inventory",
            "Product Media",
            "Review",
          ].map((label, index) => (
            <div
              key={label}
              className={`sp-step ${
                step === index + 1
                  ? "active"
                  : step > index + 1
                    ? "completed"
                    : ""
              }`}
            >
              <span>{index + 1}</span>

              <strong>{label}</strong>
            </div>
          ))}
        </div>

        {detailError && (
          <div className="sp-error" role="alert">
            <p>{detailError}</p>

            <button
              type="button"
              className="sp-button secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);

                try {
                  await refreshProduct();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Retry Loading Product
            </button>
          </div>
        )}

        {catalogError && (
          <div className="sp-error">
            {catalogError}

            <button
              type="button"
              className="sp-button secondary"
              onClick={refreshList}
            >
              Retry Catalog
            </button>
          </div>
        )}

        <div className="sp-panel">
          {step === 1 && (
            <>
              <ProductForm
                key={product?._id || "new"}
                product={product}
                catalog={catalog}
                saving={
                  busy ||
                  catalogLoading ||
                  Boolean(catalogError)
                }
                readOnly={!editable}
                onSave={saveProduct}
                onCancel={closeEditor}
              />

              {product && (
                <div className="sp-form-footer">
                  <button
                    type="button"
                    className="sp-button secondary"
                    disabled={
                      busy ||
                      Boolean(detailError)
                    }
                    onClick={() => setStep(2)}
                  >
                    View Saved Variants
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}

          {step === 2 && product && (
              <VariantManager
                product={product}
                variants={variants}
                disabled={
                  busy ||
                  Boolean(detailError)
                }
                onRefresh={refreshProduct}
                onBack={() => setStep(1)}
                onNext={() => setStep(3)}
              />
            )}

            {step === 3 && product && (
              <ProductMediaManager
                key={product._id}
                product={product}
                disabled={
                  busy ||
                  !editable ||
                  Boolean(detailError)
                }
                onRefresh={refreshProduct}
                onBusyChange={setMediaBusy}
                onBack={() => setStep(2)}
                onNext={() => setStep(4)}
              />
            )}

            {step === 4 && product && (
              <div className="sp-review">
              <h2>Product Review</h2>

              <div className="sp-review-summary">
                <h3>{product.name}</h3>

                <p>
                  {product.shortDescription ||
                    product.description}
                </p>

                <div className="sp-variant-metrics">
                  <div>
                    <small>Price Range</small>

                    <strong>
                      {formatProductPrice(
                        detail.summary
                      )}
                    </strong>
                  </div>

                  <div>
                    <small>Total Variants</small>

                    <strong>
                      {variants.length}
                    </strong>
                  </div>

                  <div>
                    <small>Available Stock</small>

                    <strong>
                      {detail.summary
                        ?.availableStock ?? "—"}
                    </strong>
                  </div>
                </div>
              </div>

              <h3>Product Gallery</h3>

              {galleryImages.length > 0 ? (
                <div className="pm-review-gallery">
                  {galleryImages.map((image) => (
                    <div key={image._id}>
                      <img
                        src={image.url}
                        alt={
                          image.alt ||
                          product.name
                        }
                        loading="lazy"
                      />

                      {image.isPrimary && (
                        <small>
                          Primary Image
                        </small>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p>
                  No product images uploaded.
                </p>
              )}

              <h3>Submission Checklist</h3>

              <div className="sp-readiness">
                {readiness.map((item) => (
                  <div key={item.label}>
                    {item.passed ? (
                      <CheckCircle2
                        size={20}
                        className="sp-success-text"
                      />
                    ) : (
                      <AlertCircle
                        size={20}
                        className="sp-warning-text"
                      />
                    )}

                    <span>{item.label}</span>

                    <small>
                      {item.passed
                        ? "Complete"
                        : "Required"}
                    </small>
                  </div>
                ))}
              </div>

              {!hasMedia && (
                <div className="sp-media-notice">
                  <Image size={30} />

                  <div>
                    <h4>Product Media Required</h4>

                    <p>
                      Upload at least one product
                      image and select a primary
                      image before submitting
                      this product for review.
                    </p>

                    <button
                      type="button"
                      className="sp-button secondary"
                      disabled={busy || mediaBusy}
                      onClick={() => setStep(3)}
                    >
                      Manage Product Images
                    </button>
                  </div>
                </div>
              )}

              <div className="sp-form-footer">
                <button
                  type="button"
                  className="sp-button secondary"
                  disabled={busy}
                  onClick={() => setStep(3)}
                  >
                    Back to Product Media
                </button>

                <button
                  type="button"
                  className="sp-button secondary"
                  disabled={busy}
                  onClick={closeEditor}
                >
                  Save & Close
                </button>

                {editable && (
                  <button
                    type="button"
                    className="sp-button primary"
                    disabled={
                      busy || !canSubmit
                    }
                    onClick={handleSubmit}
                  >
                    <Send size={16} />

                    {busy
                      ? "Submitting..."
                      : product.status === "rejected"
                      ? "Resubmit for Review"
                      : "Submit for Review"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }


  return (
    <main className="sp-page">
      <div className="sp-page-header">
        <div>
          <span className="sp-eyebrow">
            MAITHILI SELLER CENTRAL
          </span>

          <h1>Product Management</h1>

          <p>
            Manage your collections, pricing
            and inventory.
          </p>
        </div>

        <div className="sp-actions">
          <button
            type="button"
            className="sp-button secondary"
            disabled={loading || busy}
            onClick={refreshList}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            type="button"
            className="sp-button primary"
            disabled={
              busy ||
              catalogLoading ||
              Boolean(catalogError)
            }
            onClick={openCreate}
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>
      </div>

      {statsError && (
        <div className="sp-error">
          Statistics: {statsError}
        </div>
      )}

      <ProductStats
        stats={stats}
        loading={statsLoading}
      />

      {catalogError && (
        <div className="sp-error">
          Catalog: {catalogError}
        </div>
      )}

      <section className="sp-panel">
        <div className="sp-section-heading">
          <div>
            <h2>My Products</h2>

            <p>
              {pagination.total} products found
            </p>
          </div>
        </div>

        <div className="sp-toolbar">
          <div className="sp-search">
            <Search size={18} />

            <input
              aria-label="Search products"
              maxLength={100}
              placeholder="Search name or brand..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
            />
          </div>

          <select
            aria-label="Filter product status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            {PRODUCT_STATUSES.map((item) => (
              <option
                key={item.value}
                value={item.value}
              >
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {listError ? (
          <div className="sp-empty">
            <AlertCircle size={35} />

            <p>{listError}</p>

            <button
              type="button"
              className="sp-button secondary"
              onClick={refreshList}
            >
              Try Again
            </button>
          </div>
        ) : (
          <ProductTable
            products={products}
            loading={loading}
            busy={busy}
            onOpen={openProduct}
            onDelete={removeProduct}
          />
        )}

        {!listError && (
          <div className="sp-pagination">
            <span>
              Page {pagination.page} of{" "}
              {pagination.totalPages}
            </span>

            <div className="sp-actions">
              <button
                type="button"
                className="sp-button secondary"
                disabled={page <= 1 || loading}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(1, previous - 1)
                  )
                }
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <button
                type="button"
                className="sp-button secondary"
                disabled={
                  page >= pagination.totalPages ||
                  loading
                }
                onClick={() =>
                  setPage(
                    (previous) => previous + 1
                  )
                }
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}