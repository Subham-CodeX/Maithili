export const PRODUCT_STATUS = Object.freeze({
  DRAFT: "draft",

  PENDING: "pending",

  APPROVED: "approved",

  REJECTED: "rejected",

  ARCHIVED: "archived",
});

export const PRODUCT_CONDITION = Object.freeze({
  NEW: "new",
});

export const MEDIA_TYPE = Object.freeze({
  IMAGE: "image",

  VIDEO: "video",
});

export const FABRICS = Object.freeze([
  "Silk",
  "Pure Silk",
  "Cotton",
  "Cotton Silk",
  "Tussar Silk",
  "Georgette",
  "Chiffon",
  "Organza",
  "Linen",
  "Satin",
  "Velvet",
  "Crepe",
  "Net",
  "Rayon",
  "Polyester",
  "Other",
]);

export const OCCASIONS = Object.freeze([
  "Daily Wear",
  "Casual",
  "Office Wear",
  "Festive",
  "Wedding",
  "Bridal",
  "Party",
  "Traditional",
  "Other",
]);

export const CARE_INSTRUCTIONS = Object.freeze([
  "Dry Clean Only",
  "Hand Wash",
  "Machine Wash",
  "Gentle Wash",
  "Do Not Bleach",
  "Other",
]);

export const CATALOG_LIMITS = Object.freeze({
  CATEGORY_NAME_MAX: 80,

  SUBCATEGORY_NAME_MAX: 80,

  PRODUCT_NAME_MAX: 150,

  SHORT_DESCRIPTION_MAX: 300,

  DESCRIPTION_MAX: 10000,

  MAX_IMAGES: 8,

  MAX_VIDEOS: 2,

  MAX_TAGS: 15,

  MAX_VARIANTS: 50,

  MAX_ATTRIBUTES: 20,

  MAX_STOCK: 1000000,

  MAX_PRICE_PAISE: 100000000,

  DEFAULT_LOW_STOCK: 5,

  DEFAULT_PAGE_SIZE: 20,

  MAX_PAGE_SIZE: 100,
});

export const CURRENCY = "INR";