import api from "./api";

const BASE = "/seller/products";

const mediaPath = (productId) =>
  `${BASE}/${productId}/media`;

const variantPath = (productId, variantId) =>
  `${BASE}/${productId}/variants/${variantId}/image`;

const uploadConfig = (onProgress) => ({
  timeout: 600_000,

  headers: {
    "Content-Type": "multipart/form-data",
  },

  onUploadProgress: (event) => {
    if (!event.total) return;

    const percentage = Math.min(
      100,
      Math.round(
        (event.loaded / event.total) * 100
      )
    );

    onProgress?.(percentage);
  },
});

// GET PRODUCT MEDIA

export const getProductMedia = async (
  productId,
  signal
) => {
  const response = await api.get(
    mediaPath(productId),
    { signal }
  );

  return response.data.data;
};

// UPLOAD PRODUCT IMAGES

export const uploadProductImages = async (
  productId,
  files,
  onProgress
) => {
  const formData = new FormData();

  for (const file of files) {
    formData.append("images", file);
  }

  const response = await api.post(
    mediaPath(productId),
    formData,
    uploadConfig(onProgress)
  );

  return response.data.data;
};

// REORDER PRODUCT IMAGES

export const reorderProductImages = async (
  productId,
  mediaIds
) => {
  const response = await api.patch(
    `${mediaPath(productId)}/reorder`,
    { mediaIds }
  );

  return response.data.data;
};

// SET PRIMARY IMAGE

export const setPrimaryProductImage = async (
  productId,
  mediaId
) => {
  const response = await api.patch(
    `${mediaPath(productId)}/${mediaId}/primary`,
    {}
  );

  return response.data.data;
};

// REPLACE PRODUCT IMAGE

export const replaceProductImage = async (
  productId,
  mediaId,
  file,
  onProgress
) => {
  const formData = new FormData();

  formData.append("image", file);

  const response = await api.patch(
    `${mediaPath(productId)}/${mediaId}`,
    formData,
    uploadConfig(onProgress)
  );

  return response.data.data;
};

// DELETE PRODUCT IMAGE

export const deleteProductImage = async (
  productId,
  mediaId
) => {
  const response = await api.delete(
    `${mediaPath(productId)}/${mediaId}`
  );

  return response.data.data;
};

// UPLOAD OR REPLACE VARIANT IMAGE

export const uploadVariantImage = async (
  productId,
  variantId,
  file,
  onProgress
) => {
  const formData = new FormData();

  formData.append("image", file);

  const response = await api.put(
    variantPath(productId, variantId),
    formData,
    uploadConfig(onProgress)
  );

  return response.data.data;
};

// DELETE VARIANT IMAGE

export const deleteVariantImage = async (
  productId,
  variantId
) => {
  const response = await api.delete(
    variantPath(productId, variantId)
  );

  return response.data.data;
};

// ERROR HANDLING

export const getMediaError = (error) => {
  if (error?.response?.status === 429) {
    return (
      "Too many upload requests. " +
      "Please try again later."
    );
  }

  if (error?.code === "ECONNABORTED") {
    return (
      "The request timed out. Refresh the " +
      "gallery before retrying."
    );
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Unable to complete media operation."
  );
};
