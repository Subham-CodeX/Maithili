import {
  useEffect,
  useState,
} from "react";

import {
  getPublicCategories,
  getPublicProducts,
  getPublicFilters,
  getCatalogError,
} from "../services/publicCatalogService";

import {
  buildCatalogQuery,
} from "../utils/catalogUtils";


const useCatalogRequest = (
  loader,
  requestKey,
  delay = 0
) => {
  const [revision, setRevision] =
    useState(0);

  const [result, setResult] =
    useState(null);

  useEffect(() => {
    const controller =
      new AbortController();

    const timer = setTimeout(
      async () => {
        try {
          const data =
            await loader(
              requestKey,
              controller.signal
            );

          if (
            !controller.signal.aborted
          ) {
            setResult({
              requestKey,
              revision,
              data,
              error: "",
            });
          }
        } catch (error) {
          if (
            !controller.signal.aborted
          ) {
            setResult({
              requestKey,
              revision,
              data: null,
              error:
                getCatalogError(error),
            });
          }
        }
      },
      delay
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    loader,
    requestKey,
    revision,
    delay,
  ]);

  const isCurrent =
    result?.requestKey ===
      requestKey &&
    result?.revision === revision;

  return {
    data:
      isCurrent
        ? result.data
        : null,

    error:
      isCurrent
        ? result.error
        : "",

    loading: !isCurrent,

    retry: () =>
      setRevision(
        (previous) => previous + 1
      ),
  };
};


const loadCategories = (
  _key,
  signal
) =>
  getPublicCategories(signal);

const loadProducts = (
  key,
  signal
) =>
  getPublicProducts(
    buildCatalogQuery(
      new URLSearchParams(key)
    ),
    signal
  );

const loadFilters = (
  key,
  signal
) =>
  getPublicFilters(
    Object.fromEntries(
      new URLSearchParams(key)
    ),
    signal
  );


export const usePublicCatalog = (
  params
) => {
  const productKey =
    params.toString();

  const filterParams =
    new URLSearchParams();

  for (const key of [
    "category",
    "subcategory",
  ]) {
    const value =
      params.get(key);

    if (value) {
      filterParams.set(
        key,
        value
      );
    }
  }

  const categories =
    useCatalogRequest(
      loadCategories,
      "categories"
    );

  const products =
    useCatalogRequest(
      loadProducts,
      productKey,
      250
    );

  const filters =
    useCatalogRequest(
      loadFilters,
      filterParams.toString()
    );

  return {
    categories,
    products,
    filters,
  };
};
