import {
  useRef,
} from "react";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

import {
  SortableContext,
  useSortable,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  arrayMove,
} from "@dnd-kit/sortable";

import {
  CSS,
} from "@dnd-kit/utilities";

import {
  Star,
  Trash2,
  GripVertical,
  ImagePlus,
  ImageOff,
  ArrowLeft,
  ArrowRight,
  ZoomIn,
} from "lucide-react";

import {
  formatFileSize,
  IMAGE_ACCEPT,
} from "../../../utils/mediaValidation";

function ProductImageCard({
  image,
  index,
  total,
  disabled,
  onPrimary,
  onReplace,
  onDelete,
  onPreview,
  onMove,
}) {
  const inputRef = useRef(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: image._id,
    disabled,
  });

  const style = {
    transform:
      CSS.Transform.toString(transform),

    transition,

    opacity: isDragging ? 0.5 : 1,

    zIndex: isDragging ? 5 : "auto",
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`pm-image-card ${
        image.isPrimary
          ? "primary-image"
          : ""
      }`}
    >
      <div className="pm-gallery-image">
        <img
          src={image.url}
          alt={image.alt || "Product image"}
          loading="lazy"
        />

        <span className="pm-image-number">
          {index + 1}
        </span>

        {image.isPrimary && (
          <span className="pm-primary-label">
            <Star
              size={12}
              fill="currentColor"
            />
            Primary
          </span>
        )}

        <button
          type="button"
          className="pm-zoom-button"
          aria-label="Preview image"
          onClick={() =>
            onPreview(image)
          }
        >
          <ZoomIn size={18} />
        </button>
      </div>

      <div className="pm-image-info">
        <strong>
          {image.width && image.height
            ? `${image.width} × ${image.height}`
            : "Product image"}
        </strong>

        <small>
          {image.format?.toUpperCase() ||
            "IMAGE"}

          {image.bytes > 0 &&
            ` · ${formatFileSize(image.bytes)}`}
        </small>
      </div>

      {!disabled && (
        <>
          <input
            ref={inputRef}
            type="file"
            accept={IMAGE_ACCEPT}
            hidden
            onChange={(event) => {
              const file =
                event.target.files?.[0];

              event.target.value = "";

              if (file) {
                void onReplace(
                  image._id,
                  file
                );
              }
            }}
          />

          <div className="pm-image-actions">
            <button
              type="button"
              className="pm-icon-button pm-drag-handle"
              title="Drag to reorder"
              aria-label="Drag to reorder"
              {...attributes}
              {...listeners}
            >
              <GripVertical size={19} />
            </button>

            <button
              type="button"
              className="pm-icon-button"
              title="Set primary image"
              aria-label="Set primary image"
              disabled={image.isPrimary}
              onClick={() =>
                onPrimary(image._id)
              }
            >
              <Star
                size={18}
                fill={
                  image.isPrimary
                    ? "currentColor"
                    : "none"
                }
              />
            </button>

            <button
              type="button"
              className="pm-icon-button"
              title="Replace image"
              aria-label="Replace image"
              onClick={() =>
                inputRef.current?.click()
              }
            >
              <ImagePlus size={18} />
            </button>

            <button
              type="button"
              className="pm-icon-button danger"
              title="Delete image"
              aria-label="Delete image"
              onClick={() =>
                onDelete(image._id)
              }
            >
              <Trash2 size={18} />
            </button>
          </div>

          <div className="pm-reorder-buttons">
            <button
              type="button"
              className="pm-icon-button"
              disabled={index === 0}
              aria-label="Move image earlier"
              onClick={() =>
                onMove(index, index - 1)
              }
            >
              <ArrowLeft size={16} />
            </button>

            <small>Move image</small>

            <button
              type="button"
              className="pm-icon-button"
              disabled={index === total - 1}
              aria-label="Move image later"
              onClick={() =>
                onMove(index, index + 1)
              }
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </>
      )}
    </article>
  );
}

export default function ProductImageGallery({
  images,
  disabled,
  onReorder,
  onPrimary,
  onReplace,
  onDelete,
  onPreview,
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),

    useSensor(KeyboardSensor, {
      coordinateGetter:
        sortableKeyboardCoordinates,
    })
  );

  const moveImage = (
    oldIndex,
    newIndex
  ) => {
    if (
      disabled ||
      oldIndex < 0 ||
      newIndex < 0 ||
      newIndex >= images.length ||
      oldIndex === newIndex
    ) {
      return;
    }

    const reordered = arrayMove(
      images,
      oldIndex,
      newIndex
    );

    void onReorder(
      reordered.map(
        (image) => image._id
      )
    );
  };

  const handleDragEnd = ({
    active,
    over,
  }) => {
    if (
      disabled ||
      !over ||
      active.id === over.id
    ) {
      return;
    }

    const oldIndex = images.findIndex(
      (image) =>
        image._id === active.id
    );

    const newIndex = images.findIndex(
      (image) =>
        image._id === over.id
    );

    moveImage(oldIndex, newIndex);
  };

  if (!images.length) {
    return (
      <div className="pm-empty">
        <ImageOff size={42} />

        <h3>No product images</h3>

        <p>
          Upload your first product image.
          It will automatically become
          the primary image.
        </p>
      </div>
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={images.map(
          (image) => image._id
        )}
        strategy={rectSortingStrategy}
      >
        <div className="pm-gallery-grid">
          {images.map((image, index) => (
            <ProductImageCard
              key={image._id}
              image={image}
              index={index}
              total={images.length}
              disabled={disabled}
              onPrimary={onPrimary}
              onReplace={onReplace}
              onDelete={onDelete}
              onPreview={onPreview}
              onMove={moveImage}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}
