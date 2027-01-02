import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Image,
  X,
  Lock,
  AlertCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import ImageUploadDropzone from "./ImageUploadDropzone";
import ProductImageGallery from "./ProductImageGallery";
import VariantImageManager from "./VariantImageManager";

import {
  getProductMedia,
  uploadProductImages,
  reorderProductImages,
  setPrimaryProductImage,
  replaceProductImage,
  deleteProductImage,
  uploadVariantImage,
  deleteVariantImage,
  getMediaError,
} from "../../../services/productMediaService";

import {
  getProductImages,
  validateSelectedImage,
} from "../../../utils/mediaValidation";

import "../../../styles/product-media.css";

function ImagePreviewModal({
  image,
  onClose,
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="pm-preview-modal"
      aria-label="Image preview"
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
      <div className="pm-modal-content">
        <button
          type="button"
          className="pm-modal-close"
          aria-label="Close preview"
          onClick={onClose}
          autoFocus
        >
          <X size={24} />
        </button>

        <img
          src={image.url}
          alt={image.alt || "Image preview"}
        />
      </div>
    </dialog>
  );
}

export default function ProductMediaManager({
  product,
  disabled,
  onRefresh,
  onBack,
  onNext,
  onBusyChange,
}) {
  const productId = product._id;

  const [data, setData] = useState(null);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [progress, setProgress] =
    useState(0);

  const [error, setError] =
    useState("");

  const [operation, setOperation] =
    useState("");

  const [selectedCount, setSelectedCount] =
    useState(0);

  const [preview, setPreview] =
    useState(null);

  const [reloadKey, setReloadKey] =
    useState(0);

  const operationRef = useRef(false);

  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshMedia = useCallback(
    async (signal) => {
      const result =
        await getProductMedia(
          productId,
          signal
        );

      if (
        mountedRef.current &&
        !signal?.aborted
      ) {
        setData(result);
      }

      return result;
    },
    [productId]
  );

  useEffect(() => {
    const controller =
      new AbortController();

    refreshMedia(controller.signal)
      .then(() => {
        if (!controller.signal.aborted) {
          setError("");
        }
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setError(
            getMediaError(requestError)
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    refreshMedia,
    reloadKey,
  ]);

  const images = getProductImages(
    data?.media || []
  );

  const variants =
    data?.variants || [];

  const remaining =
    data?.remainingImages ?? 0;

  const readOnly =
    disabled ||
    !data?.canEdit;

  const locked =
    readOnly ||
    busy ||
    loading ||
    Boolean(error);

  // SERIALIZE ALL MEDIA MUTATIONS

  const runOperation = async (
    label,
    callback,
    successMessage
  ) => {
    if (
      operationRef.current ||
      locked
    ) {
      return false;
    }

    operationRef.current = true;

    setBusy(true);
    setError("");
    setOperation(label);
    setProgress(0);

    onBusyChange?.(true);

    let mutationCompleted = false;

    try {
      await callback();

      mutationCompleted = true;

      if (!mountedRef.current) {
        return true;
      }

      toast.success(successMessage);

      await refreshMedia();

      await onRefresh?.();

      return true;
    } catch (requestError) {
      if (mountedRef.current) {
        const message =
          getMediaError(requestError);

        setError(
          mutationCompleted
            ? "Changes were saved, but the gallery could not refresh."
            : message
        );

        toast.error(
          mutationCompleted
            ? "Refresh the gallery to see saved changes."
            : message
        );
      }

      // Do not retry a completed mutation.
      return mutationCompleted;
    } finally {
      operationRef.current = false;

      if (mountedRef.current) {
        setBusy(false);
        setProgress(0);
        setOperation("");
      }

      onBusyChange?.(false);
    }
  };

  // PRODUCT GALLERY UPLOAD

  const handleUpload = async (files) => {
    if (
      files.length === 0 ||
      files.length > remaining
    ) {
      toast.error(
        "Invalid number of selected images."
      );

      return false;
    }

    return runOperation(
      "Uploading product images",

      () =>
        uploadProductImages(
          productId,
          files,
          setProgress
        ),

      "Product images uploaded"
    );
  };

  // REORDER

  const handleReorder = async (
    mediaIds
  ) => {
    return runOperation(
      "Saving image order",

      () =>
        reorderProductImages(
          productId,
          mediaIds
        ),

      "Gallery order updated"
    );
  };

  // PRIMARY IMAGE

  const handlePrimary = async (
    mediaId
  ) => {
    return runOperation(
      "Updating primary image",

      () =>
        setPrimaryProductImage(
          productId,
          mediaId
        ),

      "Primary image updated"
    );
  };

  // REPLACE PRODUCT IMAGE

  const handleReplace = async (
    mediaId,
    file
  ) => {
    return runOperation(
      "Replacing product image",

      async () => {
        const validationError =
          await validateSelectedImage(file);

        if (validationError) {
          throw new Error(
            validationError
          );
        }

        return replaceProductImage(
          productId,
          mediaId,
          file,
          setProgress
        );
      },

      "Product image replaced"
    );
  };

  // DELETE PRODUCT IMAGE

  const handleDelete = async (
    mediaId
  ) => {
    if (locked) return false;

    const confirmed = window.confirm(
      "Delete this product image? " +
      "This action cannot be undone."
    );

    if (!confirmed) return false;

    return runOperation(
      "Deleting product image",

      () =>
        deleteProductImage(
          productId,
          mediaId
        ),

      "Product image deleted"
    );
  };

  // UPLOAD OR REPLACE VARIANT IMAGE

  const handleVariantUpload = async (
    variantId,
    file
  ) => {
    return runOperation(
      "Saving variant image",

      async () => {
        const validationError =
          await validateSelectedImage(file);

        if (validationError) {
          throw new Error(
            validationError
          );
        }

        return uploadVariantImage(
          productId,
          variantId,
          file,
          setProgress
        );
      },

      "Variant image saved"
    );
  };

  // DELETE VARIANT IMAGE

  const handleVariantDelete = async (
    variantId
  ) => {
    if (locked) return false;

    const confirmed = window.confirm(
      "Delete this variant image?"
    );

    if (!confirmed) return false;

    return runOperation(
      "Deleting variant image",

      () =>
        deleteVariantImage(
          productId,
          variantId
        ),

      "Variant image deleted"
    );
  };

  const handleRefresh = async () => {
    if (busy || loading) return;

    setLoading(true);
    setError("");

    setReloadKey(
      (previous) => previous + 1
    );

    await onRefresh?.();
  };

  const confirmNavigation = () => {
    if (busy || loading) {
      return false;
    }

    if (selectedCount > 0) {
      return window.confirm(
        "You have selected images that " +
        "have not been uploaded. " +
        "Leave without uploading them?"
      );
    }

    return true;
  };

  return (
    <div className="pm-manager">
      <header className="pm-header">
        <div>
          <h2>
            <Image size={24} />
            Product Media
          </h2>

          <p>
            Manage product photographs and
            variant-specific images.
          </p>
        </div>

        <button
          type="button"
          className="sp-button secondary"
          disabled={busy || loading}
          onClick={handleRefresh}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {data && readOnly && (
        <div className="pm-information">
          <Lock size={18} />

          Media editing is unavailable in
          this product's current status.
        </div>
      )}

      {error && (
        <div
          className="pm-error"
          role="alert"
        >
          <AlertCircle size={19} />

          <div>
            <strong>{error}</strong>

            <p>
              Refresh the gallery before
              attempting another operation.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="sp-empty">
          <div className="sp-spinner" />

          <p>Loading product media...</p>
        </div>
      ) : data ? (
        <>
          <section className="pm-section">
            <div className="pm-section-heading">
              <div>
                <h2>Product Gallery</h2>

                <p>
                  The first image is the
                  primary product image.
                </p>
              </div>

              <span className="pm-count">
                {images.length}/
                {data.maxImages}
              </span>
            </div>

            <div className="pm-capacity">
              <progress
                max={data.maxImages}
                value={images.length}
              />
            </div>

            <ProductImageGallery
              images={images}
              disabled={locked}
              onReorder={handleReorder}
              onPrimary={handlePrimary}
              onReplace={handleReplace}
              onDelete={handleDelete}
              onPreview={setPreview}
            />

            {!readOnly && (
              <ImageUploadDropzone
                remaining={remaining}
                disabled={Boolean(error)}
                busy={busy}
                progress={progress}
                onUpload={handleUpload}
                onSelectionChange={
                  setSelectedCount
                }
              />
            )}
          </section>

          <VariantImageManager
            variants={variants}
            disabled={locked}
            onUpload={handleVariantUpload}
            onDelete={handleVariantDelete}
            onPreview={setPreview}
          />
        </>
      ) : (
        <div className="pm-empty">
          <AlertCircle size={35} />

          <p>
            Unable to load product media.
          </p>

          <button
            type="button"
            className="sp-button secondary"
            onClick={handleRefresh}
          >
            Try Again
          </button>
        </div>
      )}

      {busy && (
        <div
          className="pm-operation"
          role="status"
          aria-live="polite"
        >
          <div className="sp-spinner" />

          <div>
            <strong>{operation}</strong>

            <small>
              {progress >= 100
                ? "Waiting for server confirmation..."
                : "Please wait..."}
            </small>

            {progress > 0 && (
              <progress
                max={100}
                value={progress}
              />
            )}
          </div>
        </div>
      )}

      <footer className="sp-form-footer">
        <button
          type="button"
          className="sp-button secondary"
          disabled={busy || loading}
          onClick={() => {
            if (confirmNavigation()) {
              onBack();
            }
          }}
        >
          <ArrowLeft size={17} />
          Back to Variants
        </button>

        <button
          type="button"
          className="sp-button primary"
          disabled={
            busy ||
            loading ||
            !data ||
            Boolean(error)
          }
          onClick={async () => {
            if (!confirmNavigation()) {
              return;
            }

            await onRefresh?.();

            onNext();
          }}
        >
          Continue to Review
          <ArrowRight size={17} />
        </button>
      </footer>

      {preview && (
        <ImagePreviewModal
          image={preview}
          onClose={() =>
            setPreview(null)
          }
        />
      )}
    </div>
  );
}
