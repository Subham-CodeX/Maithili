import api from "./api";

const BASE = "/catalog";

const get = async (
  path,
  params = {},
  signal
) => {
  const response = await api.get(
    `${BASE}${path}`,
    {
      params,
      signal,
      skipAuthRefresh: true,
      timeout: 20000,
    }
  );

  return response.data.data;
};


export const getPublicCategories = (
  signal
) =>
  get("/categories", {}, signal);

export const getPublicCategory = (
  slug,
  signal
) =>
  get(
    `/categories/${encodeURIComponent(slug)}`,
    {},
    signal
  );


export const getPublicProducts = (
  params = {},
  signal
) =>
  get(
    "/products",
    params,
    signal
  );

export const getPublicProduct = (
  slug,
  signal
) =>
  get(
    `/products/${encodeURIComponent(slug)}`,
    {},
    signal
  );

export const getPublicVariants = (
  slug,
  signal
) =>
  get(
    `/products/${encodeURIComponent(slug)}/variants`,
    {},
    signal
  );


export const getFeaturedProducts = (
  limit = 8,
  signal
) =>
  get(
    "/products/featured",
    { limit },
    signal
  );

export const getRelatedProducts = (
  slug,
  limit = 8,
  signal
) =>
  get(
    `/products/${encodeURIComponent(slug)}/related`,
    { limit },
    signal
  );

export const getPublicFilters = (
  params = {},
  signal
) =>
  get(
    "/filters",
    params,
    signal
  );


export const getCatalogError = (
  error
) => {
  if (
    error?.code === "ECONNABORTED"
  ) {
    return "The request took too long. Please try again.";
  }

  if (!error?.response) {
    return "Unable to connect to Maithili. Please check your internet connection.";
  }

  if (
    error.response.status === 429
  ) {
    return "Too many requests. Please wait a moment and try again.";
  }

  if (
    error.response.status >= 500
  ) {
    return "The catalog is temporarily unavailable. Please try again.";
  }

  return (
    error.response.data?.message ||
    "Unable to load the catalog."
  );
};
