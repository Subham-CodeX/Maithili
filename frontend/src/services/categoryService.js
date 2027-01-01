import api from "./api";

const BASE = "/admin/catalog";

const getPath = (type) =>
  `${BASE}/${
    type === "subcategory"
      ? "subcategories"
      : "categories"
  }`;

export const getCatalogStats = async (
  signal
) => {
  const response = await api.get(
    `${BASE}/stats`,
    { signal }
  );

  return response.data.data;
};

export const getCatalogItems = async (
  type,
  params = {},
  signal
) => {
  const response = await api.get(
    getPath(type),
    {
      params,
      signal,
    }
  );

  return response.data.data;
};

export const getCatalogItem = async (
  type,
  id
) => {
  const response = await api.get(
    `${getPath(type)}/${id}`
  );

  return response.data.data;
};

export const createCatalogItem = async (
  type,
  data
) => {
  const response = await api.post(
    getPath(type),
    data
  );

  return response.data;
};

export const updateCatalogItem = async (
  type,
  id,
  data
) => {
  const response = await api.patch(
    `${getPath(type)}/${id}`,
    data
  );

  return response.data;
};

export const deleteCatalogItem = async (
  type,
  id
) => {
  const response = await api.delete(
    `${getPath(type)}/${id}`
  );

  return response.data;
};

export const getAllCategories = async (
  signal
) => {
  const categories = [];

  let page = 1;
  let totalPages;

  do {
    const result = await getCatalogItems(
      "category",
      {
        page,
        limit: 100,
      },
      signal
    );

    categories.push(...result.items);

    totalPages =
      result.pagination.totalPages;

    page++;
  } while (page <= totalPages);

  return categories;
};

export const getCatalogError = (error) =>
  error.response?.data?.message ||
  error.message ||
  "Something went wrong. Please try again.";