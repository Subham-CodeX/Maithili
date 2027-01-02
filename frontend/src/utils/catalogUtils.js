export const PAGE_SIZE = 20;

export const MAX_PRICE_RUPEES =
  1000000;

export const SORT_OPTIONS = [
  {
    value: "newest",
    label: "Newest Arrivals",
  },
  {
    value: "relevance",
    label: "Relevance",
  },
  {
    value: "price-asc",
    label: "Price: Low to High",
  },
  {
    value: "price-desc",
    label: "Price: High to Low",
  },
  {
    value: "popular",
    label: "Most Popular",
  },
  {
    value: "rating",
    label: "Highest Rated",
  },
  {
    value: "discount",
    label: "Biggest Discount",
  },
];

export const FILTER_LABELS = {
  search: "Search",
  category: "Category",
  subcategory: "Subcategory",
  fabric: "Fabric",
  occasion: "Occasion",
  brand: "Brand",
  color: "Colour",
  size: "Size",
  minPrice: "Min. price",
  maxPrice: "Max. price",
  inStock: "In stock",
  featured: "Featured",
};

const TEXT_LIMITS = {
  search: 100,
  fabric: 100,
  occasion: 100,
  brand: 100,
  color: 80,
  size: 50,
};

const SLUG_PATTERN =
  /^[\p{L}\p{M}\p{N}]+(?:-[\p{L}\p{M}\p{N}]+)*$/u;

const PRICE_PATTERN =
  /^\d{1,7}(\.\d{1,2})?$/;

const moneyFormatter =
  new Intl.NumberFormat(
    "en-IN",
    {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  );

export const formatCatalogPrice = (
  paise
) => {
  if (
    typeof paise !== "number" ||
    !Number.isFinite(paise) ||
    paise < 0
  ) {
    return "Price unavailable";
  }

  return moneyFormatter.format(
    paise / 100
  );
};

export const formatPriceRange = (
  summary = {}
) => {
  const {
    minPrice,
    maxPrice,
  } = summary;

  if (
    typeof minPrice !== "number"
  ) {
    return "Price unavailable";
  }

  if (
    typeof maxPrice !== "number" ||
    minPrice === maxPrice
  ) {
    return formatCatalogPrice(
      minPrice
    );
  }

  return `${formatCatalogPrice(minPrice)} – ${formatCatalogPrice(maxPrice)}`;
};

export const validatePriceRange = (
  minPrice,
  maxPrice
) => {
  for (const value of [
    minPrice,
    maxPrice,
  ]) {
    if (
      value !== "" &&
      (
        !PRICE_PATTERN.test(value) ||
        Number(value) >
          MAX_PRICE_RUPEES
      )
    ) {
      return "Enter a valid price between ₹0 and ₹10,00,000.";
    }
  }

  if (
    minPrice !== "" &&
    maxPrice !== "" &&
    Number(minPrice) >
      Number(maxPrice)
  ) {
    return "Minimum price cannot exceed maximum price.";
  }

  return "";
};

export const normalizeCatalogParams = (
  input
) => {
  const source =
    new URLSearchParams(input);

  const result =
    new URLSearchParams();

  for (
    const [key, maxLength]
      of Object.entries(TEXT_LIMITS)
  ) {
    const value = (
      source.get(key) || ""
    )
      .trim()
      .slice(0, maxLength);

    if (value) {
      result.set(key, value);
    }
  }

  for (const key of [
    "category",
    "subcategory",
  ]) {
    const value = (
      source.get(key) || ""
    ).trim();

    if (
      value.length <= 160 &&
      SLUG_PATTERN.test(value)
    ) {
      result.set(key, value);
    }
  }

  if (!result.has("category")) {
    result.delete("subcategory");
  }

  const minPrice =
    source.get("minPrice") || "";

  const maxPrice =
    source.get("maxPrice") || "";

  if (
    !validatePriceRange(
      minPrice,
      maxPrice
    )
  ) {
    if (minPrice !== "") {
      result.set(
        "minPrice",
        minPrice
      );
    }

    if (maxPrice !== "") {
      result.set(
        "maxPrice",
        maxPrice
      );
    }
  }

  for (const key of [
    "inStock",
    "featured",
  ]) {
    if (
      source.get(key) === "true"
    ) {
      result.set(key, "true");
    }
  }

  const sort =
    source.get("sort");

  const validSort =
    SORT_OPTIONS.some(
      (option) =>
        option.value === sort
    );

  if (
    validSort &&
    (
      sort !== "relevance" ||
      result.has("search")
    )
  ) {
    result.set("sort", sort);
  }

  const page =
    source.get("page") || "1";

  if (
    /^\d+$/.test(page) &&
    Number.isSafeInteger(
      Number(page)
    ) &&
    Number(page) >= 1 &&
    Number(page) <= 1000
  ) {
    if (Number(page) > 1) {
      result.set(
        "page",
        String(Number(page))
      );
    }
  }

  return result;
};

export const buildCatalogQuery = (
  params
) => {
  const normalized =
    normalizeCatalogParams(params);

  return {
    ...Object.fromEntries(
      normalized.entries()
    ),

    page:
      normalized.get("page") ||
      "1",

    limit: String(PAGE_SIZE),

    sort:
      normalized.get("sort") ||
      (
        normalized.has("search")
          ? "relevance"
          : "newest"
      ),
  };
};

export const countActiveFilters = (
  params
) =>
  Object.keys(FILTER_LABELS)
    .filter(
      (key) =>
        key !== "search" &&
        params.has(key)
    )
    .length;


export const getPaginationItems = (
  currentPage,
  totalPages
) => {
  if (totalPages <= 7) {
    return Array.from(
      { length: totalPages },
      (_, index) => index + 1
    );
  }

  const pages = new Set([
    1,
    totalPages,
  ]);

  for (
    let page = currentPage - 2;
    page <= currentPage + 2;
    page++
  ) {
    if (
      page >= 1 &&
      page <= totalPages
    ) {
      pages.add(page);
    }
  }

  const sorted = [...pages]
    .sort((a, b) => a - b);

  const result = [];

  sorted.forEach(
    (page, index) => {
      if (
        index > 0 &&
        page - sorted[index - 1] > 1
      ) {
        result.push(
          `ellipsis-${page}`
        );
      }

      result.push(page);
    }
  );

  return result;
};
