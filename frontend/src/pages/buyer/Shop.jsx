import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  Link,
  useSearchParams,
} from "react-router-dom";

import toast from "react-hot-toast";

import {
  ChevronRight,
  ShoppingBag,
} from "lucide-react";

import CategoryNavigation
  from "../../components/catalog/CategoryNavigation";

import CatalogSearch
  from "../../components/catalog/CatalogSearch";

import ProductGrid
  from "../../components/catalog/ProductGrid";

import CatalogFilters
  from "../../components/catalog/CatalogFilters";

import ActiveFilters
  from "../../components/catalog/ActiveFilters";

import MobileFilterDrawer
  from "../../components/catalog/MobileFilterDrawer";

import CatalogToolbar
  from "../../components/catalog/CatalogToolbar";

import CatalogPagination
  from "../../components/catalog/CatalogPagination";

import {
  usePublicCatalog,
} from "../../hooks/usePublicCatalog";

import {
  normalizeCatalogParams,
  countActiveFilters,
  FILTER_LABELS,
} from "../../utils/catalogUtils";

import "../../styles/public-catalog.css";

export default function Shop() {
  const [
    searchParams,
    setSearchParams,
  ] = useSearchParams();

  const [
    mobileFiltersOpen,
    setMobileFiltersOpen,
  ] = useState(false);

  const resultsRef =
    useRef(null);

  const params = useMemo(
    () =>
      normalizeCatalogParams(
        searchParams
      ),
    [searchParams]
  );


  useEffect(() => {
    if (
      searchParams.toString() !==
      params.toString()
    ) {
      setSearchParams(
        params,
        { replace: true }
      );
    }
  }, [
    searchParams,
    params,
    setSearchParams,
  ]);

  const {
    categories,
    products,
    filters,
  } = usePublicCatalog(params);

  const categoryList =
    categories.data || [];

  const productList =
    products.data?.products || [];

  const pagination =
    products.data?.pagination;

  const filterOptions =
    filters.data || {};

  const selectedCategory =
    params.get("category") || "";

  const selectedSubcategory =
    params.get("subcategory") || "";

  const search =
    params.get("search") || "";

  const sort =
    params.get("sort") ||
    (
      search
        ? "relevance"
        : "newest"
    );

  const currentCategory =
    categoryList.find(
      (category) =>
        category.slug ===
        selectedCategory
    );

  const currentSubcategory =
    currentCategory
      ?.subcategories
      ?.find(
        (subcategory) =>
          subcategory.slug ===
          selectedSubcategory
      );


  const updateParams = (
    changes,
    resetPage = true
  ) => {
    setSearchParams(
      (previous) => {
        const next =
          normalizeCatalogParams(
            previous
          );

        const taxonomyChanged =
          (
            Object.hasOwn(
              changes,
              "category"
            ) &&
            (
              next.get("category") ||
              ""
            ) !== changes.category
          ) ||
          (
            Object.hasOwn(
              changes,
              "subcategory"
            ) &&
            (
              next.get("subcategory") ||
              ""
            ) !== changes.subcategory
          );


        if (taxonomyChanged) {
          for (const key of [
            "fabric",
            "occasion",
            "brand",
            "color",
            "size",
            "minPrice",
            "maxPrice",
          ]) {
            next.delete(key);
          }
        }

        if (
          Object.hasOwn(
            changes,
            "category"
          ) &&
          (
            next.get("category") ||
            ""
          ) !== changes.category
        ) {
          next.delete("subcategory");
        }

        for (
          const [key, value]
            of Object.entries(changes)
        ) {
          if (
            value === "" ||
            value === null ||
            value === undefined ||
            value === false
          ) {
            next.delete(key);
          } else {
            next.set(
              key,
              String(value)
            );
          }
        }

        if (resetPage) {
          next.delete("page");
        }

        if (
          !next.has("search") &&
          next.get("sort") ===
            "relevance"
        ) {
          next.delete("sort");
        }

        return normalizeCatalogParams(
          next
        );
      }
    );
  };


  const handleCategoryChange = (
    category,
    subcategory
  ) => {
    updateParams({
      category,
      subcategory,
    });
  };

  const handleSearch = (
    value
  ) => {
    updateParams({
      search: value,
      sort:
        value
          ? "relevance"
          : "newest",
    });
  };

  const clearFilters = () => {
    setSearchParams(
      (previous) => {
        const next =
          normalizeCatalogParams(
            previous
          );

        for (
          const key
            of Object.keys(FILTER_LABELS)
        ) {
          if (key !== "search") {
            next.delete(key);
          }
        }

        next.delete("page");

        return next;
      }
    );
  };

  const clearEverything = () => {
    setSearchParams(
      new URLSearchParams()
    );
  };

  const removeFilter = (
    key
  ) => {
    updateParams({
      [key]: "",
    });
  };

  const handlePageChange = (
    page
  ) => {
    updateParams(
      {
        page:
          page === 1
            ? ""
            : String(page),
      },
      false
    );

    resultsRef.current
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  };


  const closeMobileFilters =
    useCallback(() => {
      setMobileFiltersOpen(false);
    }, []);

  const handleProductSelect = (
    product
  ) => {
    // Full product detail navigation
    // will be enabled in Stage 3F.3.

    toast(
      `Product details for ${product.name} will be available soon.`,
      {
        icon: "🛍️",
        id: "product-details-coming-soon",
      }
    );
  };

  const filterProps = {
    params,

    categories: categoryList,
    options: filterOptions,
    loading: filters.loading,
    error: filters.error,
    onRetry: filters.retry,
    onChange: updateParams,
    onClear: clearFilters,
  };

  const heading =
    currentSubcategory?.name ||
    currentCategory?.name ||
    "Explore Our Collection";

  return (
    <div className="pc-shop">

      <section className="pc-shop-hero">
        <div className="pc-hero-inner">
          <span className="pc-hero-eyebrow">
            THE MAITHILI COLLECTION
          </span>

          <ShoppingBag
            size={30}
            aria-hidden="true"
          />

          <h1>{heading}</h1>

          <p>
            Discover timeless elegance,
            traditional craftsmanship
            and beautiful fashion.
          </p>
        </div>
      </section>

      <div className="pc-shop-container">

        <nav
          className="pc-breadcrumb"
          aria-label="Breadcrumb"
        >
          <Link to="/">
            Home
          </Link>

          <ChevronRight size={14} />

          {
            selectedCategory ? (
              <Link to="/shop">
                Shop
              </Link>
            ) : (
              <span aria-current="page">
                Shop
              </span>
            )
          }

          {selectedCategory && (
            <>
              <ChevronRight size={14} />

              {selectedSubcategory ? (
                <Link
                  to={`/shop?category=${encodeURIComponent(selectedCategory)}`}
                >
                  {
                    currentCategory?.name ||
                    selectedCategory
                  }
                </Link>
              ) : (
                <span aria-current="page">
                  {
                    currentCategory?.name ||
                    selectedCategory
                  }
                </span>
              )}
            </>
          )}

          {selectedSubcategory && (
            <>
              <ChevronRight size={14} />

              <span aria-current="page">
                {
                  currentSubcategory?.name ||
                  selectedSubcategory
                }
              </span>
            </>
          )}
        </nav>


        <CatalogSearch
          key={search}
          value={search}
          onSearch={handleSearch}
        />


        <CategoryNavigation
          categories={categoryList}
          selectedCategory={
            selectedCategory
          }
          selectedSubcategory={
            selectedSubcategory
          }
          loading={
            categories.loading
          }
          error={categories.error}
          onRetry={categories.retry}
          onChange={
            handleCategoryChange
          }
        />


        <div className="pc-catalog-layout">
          <aside className="pc-desktop-sidebar">
            <CatalogFilters
              {...filterProps}
            />
          </aside>

          <section
            ref={resultsRef}
            className="pc-catalog-results"
            aria-label="Product results"
          >
            {search && (
              <h2 className="pc-search-heading">
                Search results for
                {" “"}
                {search}
                {"”"}
              </h2>
            )}

            <CatalogToolbar
              total={
                pagination?.total || 0
              }
              loading={
                products.loading
              }
              error={
                Boolean(products.error)
              }
              sort={sort}
              hasSearch={
                Boolean(search)
              }
              filterCount={
                countActiveFilters(
                  params
                )
              }
              onSort={(value) =>
                updateParams({
                  sort: value,
                })
              }
              onOpenFilters={() =>
                setMobileFiltersOpen(
                  true
                )
              }
            />

            <ActiveFilters
              params={params}
              categories={categoryList}
              onRemove={removeFilter}
              onClear={clearEverything}
            />

            <ProductGrid
              products={productList}
              loading={
                products.loading
              }
              error={products.error}
              onRetry={products.retry}
              onClear={clearEverything}
              onSelect={
                handleProductSelect
              }
            />

            {
              !products.loading &&
              !products.error && (
                <CatalogPagination
                  pagination={
                    pagination
                  }
                  onChange={
                    handlePageChange
                  }
                />
              )
            }
          </section>
        </div>
      </div>


      <MobileFilterDrawer
        open={mobileFiltersOpen}
        onClose={closeMobileFilters}
      >
        <CatalogFilters
          {...filterProps}
        />
      </MobileFilterDrawer>
    </div>
  );
}
