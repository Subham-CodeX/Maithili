import ApiError from "../utils/ApiError.js";

import {
  MEDIA_LIMITS,
  getMediaRootFolder,
} from "../config/mediaConfig.js";

import {
  MEDIA_TYPE,
} from "../config/catalogConfig.js";

const invalidMedia = (message) => {
  throw new ApiError(
    400,
    message,
    "INVALID_PRODUCT_MEDIA"
  );
};

const UUID_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

const validateCloudImage = (
  image,
  expectedPrefix
) => {
  if (
    typeof image.publicId !== "string" ||
    !image.publicId.startsWith(
      expectedPrefix
    )
  ) {
    invalidMedia(
      "Invalid image ownership or storage location"
    );
  }

  const assetId = image.publicId.slice(
    expectedPrefix.length
  );

  if (!UUID_PATTERN.test(assetId)) {
    invalidMedia(
      "Invalid cloud image identifier"
    );
  }

  if (image.format !== "webp") {
    invalidMedia(
      "Product images must be optimized WebP images"
    );
  }

  if (
    !Number.isSafeInteger(image.width) ||
    !Number.isSafeInteger(image.height) ||

    image.width < 1 ||
    image.height < 1 ||

    image.width >
      MEDIA_LIMITS.OUTPUT_WIDTH ||

    image.height >
      MEDIA_LIMITS.OUTPUT_HEIGHT
  ) {
    invalidMedia(
      "Invalid optimized image dimensions"
    );
  }

  if (
    !Number.isSafeInteger(image.bytes) ||
    image.bytes <= 0
  ) {
    invalidMedia(
      "Invalid image size metadata"
    );
  }

  let url;

  try {
    url = new URL(image.url);
  } catch {
    invalidMedia("Invalid image URL");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== "res.cloudinary.com" ||
    url.username ||
    url.password ||
    url.port
  ) {
    invalidMedia(
      "Image must use a secure Cloudinary URL"
    );
  }

  const expectedCloudName =
    process.env.CLOUDINARY_CLOUD_NAME?.trim();

  const cloudName =
    url.pathname.split("/")[1];

  if (
    !expectedCloudName ||
    cloudName !== expectedCloudName
  ) {
    invalidMedia(
      "Image belongs to an unexpected cloud account"
    );
  }

  if (
    !url.pathname.startsWith(
      `/${cloudName}/image/upload/`
    ) ||

    !url.pathname.endsWith(
      `/${image.publicId}.webp`
    )
  ) {
    invalidMedia(
      "Image URL does not match its cloud identifier"
    );
  }
};

export const validateSubmissionMedia = (
  product,
  variants = []
) => {
  const media = Array.from(
    product.media || []
  );

  const images = media.filter(
    (item) =>
      item.type === MEDIA_TYPE.IMAGE
  );

  if (images.length === 0) {
    throw new ApiError(
      400,
      "Add at least one product image",
      "PRODUCT_IMAGE_REQUIRED"
    );
  }

  if (
    images.length >
    MEDIA_LIMITS.MAX_PRODUCT_IMAGES
  ) {
    invalidMedia(
      "Maximum product image limit exceeded"
    );
  }

  const primaryImages = images.filter(
    (image) => image.isPrimary
  );

  if (primaryImages.length !== 1) {
    throw new ApiError(
      400,
      "Select exactly one primary product image",
      "PRIMARY_IMAGE_REQUIRED"
    );
  }

  const sortedMedia = [...media].sort(
    (a, b) =>
      a.displayOrder - b.displayOrder
  );

  const mediaIds = new Set();
  const publicIds = new Set();

  for (
    let index = 0;
    index < sortedMedia.length;
    index++
  ) {
    const item = sortedMedia[index];

    if (
      !Number.isSafeInteger(
        item.displayOrder
      ) ||

      item.displayOrder !== index
    ) {
      invalidMedia(
        "Product gallery order is inconsistent"
      );
    }

    const id = String(item._id || "");

    if (
      !/^[a-f0-9]{24}$/i.test(id) ||
      mediaIds.has(id)
    ) {
      invalidMedia(
        "Invalid or duplicate media identifier"
      );
    }

    mediaIds.add(id);

    if (
      item.type !== MEDIA_TYPE.IMAGE &&
      item.isPrimary
    ) {
      invalidMedia(
        "Only an image can be primary"
      );
    }
  }

  if (
    !sortedMedia[0]?.isPrimary ||
    sortedMedia[0]?.type !==
      MEDIA_TYPE.IMAGE
  ) {
    invalidMedia(
      "Primary image must be first in the gallery"
    );
  }

  const productPrefix =
    `${getMediaRootFolder()}/sellers/` +
    `${product.seller}/products/` +
    `${product._id}/`;

  for (const image of images) {
    validateCloudImage(
      image,
      `${productPrefix}gallery/`
    );

    if (publicIds.has(image.publicId)) {
      invalidMedia(
        "Duplicate cloud image reference"
      );
    }

    publicIds.add(image.publicId);
  }

  for (const variant of variants) {
    const image = variant.image;

    const hasImageData = Boolean(
      image?.url ||
      image?.publicId ||
      image?.format ||
      image?.width ||
      image?.height ||
      image?.bytes
    );

    if (!hasImageData) {
      continue;
    }

    validateCloudImage(
      image,

      `${productPrefix}variants/` +
      `${variant._id}/`
    );

    if (publicIds.has(image.publicId)) {
      invalidMedia(
        "Duplicate variant image reference"
      );
    }

    publicIds.add(image.publicId);
  }

  return true;
};
