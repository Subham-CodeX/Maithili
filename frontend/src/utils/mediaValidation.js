export const MEDIA_LIMITS = Object.freeze({
  MAX_IMAGES: 8,

  MAX_FILE_SIZE: 5 * 1024 * 1024,

  MIN_WIDTH: 100,

  MIN_HEIGHT: 100,

  MAX_WIDTH: 6000,

  MAX_HEIGHT: 6000,
});

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

export const IMAGE_ACCEPT =
  ALLOWED_IMAGE_TYPES.join(",");

export const formatFileSize = (bytes = 0) => {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(
    bytes / (1024 * 1024)
  ).toFixed(2)} MB`;
};

export const validateImageFile = (file) => {
  if (!(file instanceof File)) {
    return "Invalid image file.";
  }

  if (
    !ALLOWED_IMAGE_TYPES.includes(
      file.type
    )
  ) {
    return "Only JPEG, PNG and WebP are allowed.";
  }

  if (file.size === 0) {
    return "The selected image is empty.";
  }

  if (
    file.size >
    MEDIA_LIMITS.MAX_FILE_SIZE
  ) {
    return "Image must be 5 MB or smaller.";
  }

  return null;
};

export const validateImageDimensions =
  async (file) => {
    const url = URL.createObjectURL(file);

    try {
      const image = new Image();

      await new Promise(
        (resolve, reject) => {
          image.onload = resolve;

          image.onerror = () =>
            reject(
              new Error(
                "Unable to decode image."
              )
            );

          image.src = url;
        }
      );

      const width = image.naturalWidth;
      const height = image.naturalHeight;

      if (
        width < MEDIA_LIMITS.MIN_WIDTH ||
        height < MEDIA_LIMITS.MIN_HEIGHT
      ) {
        return (
          "Image must be at least " +
          "100 × 100 pixels."
        );
      }

      if (
        width > MEDIA_LIMITS.MAX_WIDTH ||
        height > MEDIA_LIMITS.MAX_HEIGHT
      ) {
        return (
          "Image dimensions cannot exceed " +
          "6000 × 6000 pixels."
        );
      }

      return null;
    } catch {
      return "Invalid or corrupted image.";
    } finally {
      URL.revokeObjectURL(url);
    }
  };

export const validateSelectedImage =
  async (file) => {
    const fileError =
      validateImageFile(file);

    if (fileError) {
      return fileError;
    }

    return validateImageDimensions(file);
  };

export const getProductImages = (
  media = []
) => {
  return media
    .filter(
      (item) => item.type === "image"
    )
    .sort(
      (a, b) =>
        (a.displayOrder ?? 0) -
        (b.displayOrder ?? 0)
    );
};

export const getPrimaryImage = (
  media = []
) => {
  const images =
    getProductImages(media);

  return (
    images.find(
      (image) => image.isPrimary
    ) ||
    images[0] ||
    null
  );
};

export const hasValidGallery = (
  media = []
) => {
  const images =
    getProductImages(media);

  return (
    images.length > 0 &&
    images.length <=
      MEDIA_LIMITS.MAX_IMAGES &&
    images.filter(
      (image) => image.isPrimary
    ).length === 1 &&
    images.every(
      (image) =>
        Boolean(image._id) &&
        Boolean(image.publicId) &&
        typeof image.url === "string" &&
        image.url.startsWith("https://") &&
        image.format === "webp"
    )
  );
};
