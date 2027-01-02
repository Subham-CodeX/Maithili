import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  UploadCloud,
  X,
  Upload,
  ImagePlus,
} from "lucide-react";

import {
  IMAGE_ACCEPT,
  formatFileSize,
  validateSelectedImage,
} from "../../../utils/mediaValidation";

function LocalPreview({ file }) {
  const imageRef = useRef(null);

  useEffect(() => {
    const image = imageRef.current;

    const url =
      URL.createObjectURL(file);

    if (image) {
      image.src = url;
    }

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    <img
      ref={imageRef}
      alt={file.name}
    />
  );
}

export default function ImageUploadDropzone({
  remaining,
  disabled,
  busy,
  progress,
  onUpload,
  onSelectionChange,
}) {
  const inputRef = useRef(null);

  const validatingRef = useRef(false);

  const [files, setFiles] = useState([]);

  const [dragging, setDragging] =
    useState(false);

  const [validating, setValidating] =
    useState(false);

  const [errors, setErrors] =
    useState([]);

  const locked =
    disabled ||
    busy ||
    validating;

  const updateFiles = (nextFiles) => {
    setFiles(nextFiles);

    onSelectionChange?.(
      nextFiles.length
    );
  };

  const selectFiles = async (
    incomingFiles
  ) => {
    if (
      locked ||
      validatingRef.current ||
      remaining <= 0
    ) {
      return;
    }

    validatingRef.current = true;

    setValidating(true);

    const nextErrors = [];
    const accepted = [...files];

    try {
      for (
        const file of incomingFiles
      ) {
        if (
          accepted.length >= remaining
        ) {
          nextErrors.push(
            "Maximum gallery capacity reached."
          );

          break;
        }

        const duplicate = accepted.some(
          (existing) =>
            existing.name === file.name &&
            existing.size === file.size &&
            existing.lastModified ===
              file.lastModified
        );

        if (duplicate) {
          nextErrors.push(
            `${file.name}: Already selected.`
          );

          continue;
        }

        const error =
          await validateSelectedImage(file);

        if (error) {
          nextErrors.push(
            `${file.name}: ${error}`
          );

          continue;
        }

        accepted.push(file);
      }

      updateFiles(accepted);
      setErrors(nextErrors);
    } finally {
      validatingRef.current = false;

      setValidating(false);
    }
  };

  const removeFile = (index) => {
    if (locked) return;

    updateFiles(
      files.filter(
        (_, position) =>
          position !== index
      )
    );
  };

  const handleUpload = async () => {
    if (
      locked ||
      !files.length ||
      files.length > remaining
    ) {
      return;
    }

    const successful =
      await onUpload(files);

    if (successful) {
      updateFiles([]);
      setErrors([]);
    }
  };

  return (
    <section className="pm-upload-section">
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        multiple
        hidden
        disabled={locked}
        onChange={(event) => {
          const selected = Array.from(
            event.target.files || []
          );

          event.target.value = "";

          void selectFiles(selected);
        }}
      />

      <div
        className={`pm-dropzone ${
          dragging ? "dragging" : ""
        } ${
          locked || remaining <= 0
            ? "disabled"
            : ""
        }`}
        onDragOver={(event) => {
          event.preventDefault();

          if (
            !locked &&
            remaining > 0
          ) {
            setDragging(true);
          }
        }}
        onDragLeave={() =>
          setDragging(false)
        }
        onDrop={(event) => {
          event.preventDefault();

          setDragging(false);

          void selectFiles(
            Array.from(
              event.dataTransfer.files
            )
          );
        }}
      >
        <div className="pm-upload-icon">
          <UploadCloud size={34} />
        </div>

        <h3>
          {remaining <= 0
            ? "Gallery is full"
            : "Drag & drop product images"}
        </h3>

        <p>
          JPEG, PNG or WebP · Maximum 5 MB
          per image
        </p>

        <small>
          {remaining} image slots available
        </small>

        <button
          type="button"
          className="sp-button primary"
          disabled={
            locked ||
            remaining <= 0
          }
          onClick={() =>
            inputRef.current?.click()
          }
        >
          <ImagePlus size={17} />

          {validating
            ? "Validating..."
            : "Browse Images"}
        </button>
      </div>

      {errors.length > 0 && (
        <div
          className="pm-error"
          role="alert"
        >
          {errors.map((error, index) => (
            <p key={`${index}-${error}`}>
              {error}
            </p>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className="pm-selected">
          <div className="pm-section-heading">
            <h3>
              Selected Images ({files.length})
            </h3>

            <button
              type="button"
              className="sp-button secondary"
              disabled={locked}
              onClick={() =>
                updateFiles([])
              }
            >
              Clear All
            </button>
          </div>

          <div className="pm-preview-grid">
            {files.map((file, index) => (
              <article
                className="pm-preview-card"
                key={
                  `${file.name}-` +
                  `${file.lastModified}-` +
                  `${index}`
                }
              >
                <div className="pm-preview-image">
                  <LocalPreview file={file} />

                  <button
                    type="button"
                    className="pm-remove-preview"
                    aria-label={
                      `Remove ${file.name}`
                    }
                    disabled={locked}
                    onClick={() =>
                      removeFile(index)
                    }
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="pm-preview-info">
                  <strong title={file.name}>
                    {file.name}
                  </strong>

                  <small>
                    {formatFileSize(file.size)}
                  </small>
                </div>
              </article>
            ))}
          </div>

          {files.length > remaining && (
            <p className="pm-error">
              Remove excess selected images
              before uploading.
            </p>
          )}

          {busy && (
            <div className="pm-progress">
              <div className="pm-section-heading">
                <span>
                  {progress >= 100
                    ? "Processing and saving images..."
                    : "Uploading images..."}
                </span>

                <strong>
                  {progress}%
                </strong>
              </div>

              <progress
                max={100}
                value={progress}
              />
            </div>
          )}

          <button
            type="button"
            className="sp-button primary"
            disabled={
              locked ||
              files.length > remaining
            }
            onClick={handleUpload}
          >
            <Upload size={17} />

            {busy
              ? "Uploading..."
              : `Upload ${files.length} Images`}
          </button>
        </div>
      )}
    </section>
  );
}
