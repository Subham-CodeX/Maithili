import api from "./api";

const BASE = "/seller/products";

export const getSellerCatalog = async (signal) => {
  const response = await api.get(
    `${BASE}/catalog`,
    { signal }
  );

  return response.data.data;
};

export const getSellerProductStats = async (
  signal
) => {
  const response = await api.get(
    `${BASE}/stats`,
    { signal }
  );

  return response.data.data;
};

export const getSellerProducts = async (
  params = {},
  signal
) => {
  const response = await api.get(BASE, {
    params,
    signal,
  });

  return response.data.data;
};

export const getSellerProduct = async (
  productId,
  signal
) => {
  const response = await api.get(
    `${BASE}/${productId}`,
    { signal }
  );

  return response.data.data;
};

export const createSellerProduct = async (
  data
) => {
  const response = await api.post(
    BASE,
    data
  );

  return response.data.data;
};

export const updateSellerProduct = async (
  productId,
  data
) => {
  const response = await api.patch(
    `${BASE}/${productId}`,
    data
  );

  return response.data.data;
};

export const deleteSellerProduct = async (
  productId
) => {
  const response = await api.delete(
    `${BASE}/${productId}`
  );

  return response.data;
};

export const createSellerVariant = async (
  productId,
  data
) => {
  const response = await api.post(
    `${BASE}/${productId}/variants`,
    data
  );

  return response.data.data;
};

export const updateSellerVariant = async (
  productId,
  variantId,
  data
) => {
  const response = await api.patch(
    `${BASE}/${productId}/variants/${variantId}`,
    data
  );

  return response.data.data;
};

export const deleteSellerVariant = async (
  productId,
  variantId
) => {
  const response = await api.delete(
    `${BASE}/${productId}/variants/${variantId}`
  );

  return response.data;
};

export const submitSellerProduct = async (
  productId
) => {
  const response = await api.post(
    `${BASE}/${productId}/submit`,
    {}
  );

  return response.data.data;
};

export const getProductError = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong. Please try again.";

export const getSellerModerationHistory =
  async (
    productId,
    params = {},
    signal
  ) => {
    const response = await api.get(
      `${BASE}/${productId}/moderation-history`,
      {
        params,
        signal,
      }
    );

    return response.data.data;
  };