export const ROLES = Object.freeze({
  ADMIN: "admin",
  SELLER: "seller",
  BUYER: "buyer",
});

export const getAuthError = (error) => {
  const data = error?.response?.data;

  if (data) {
    return {
      message:
        data.message ||
        "Something went wrong.",

      code:
        data.code ||
        "REQUEST_FAILED",

      status:
        error.response.status,

      details:
        data.details ||
        data.errors ||
        [],
    };
  }

  if (
    error?.code === "ERR_NETWORK" ||
    error?.code === "ECONNABORTED"
  ) {
    return {
      message:
        "Unable to connect to Maithili. Please check your internet connection and try again.",

      code: "NETWORK_ERROR",

      status: null,

      details: [],
    };
  }

  return {
    message:
      error?.message ||
      "An unexpected error occurred.",

    code:
      error?.code ||
      "UNKNOWN_ERROR",

    status:
      error?.status ||
      null,

    details:
      error?.details ||
      [],
  };
};

export const getRoleLabel = (role) => {
  switch (role) {
    case ROLES.ADMIN:
      return "Administrator";

    case ROLES.SELLER:
      return "Seller";

    case ROLES.BUYER:
      return "Buyer";

    default:
      return "Member";
  }
};

export const getRoleRedirect = (role) => {
  switch (role) {
    case ROLES.ADMIN:
      return "/admin";

    case ROLES.SELLER:
      return "/seller";

    case ROLES.BUYER:
      return "/account";

    default:
      return "/unauthorized";
  }
};


export const maskEmail = (email = "") => {
  const [name, domain] = email.split("@");

  if (!name || !domain) {
    return email;
  }

  return `${name.slice(0, 2)}***@${domain}`;
};

export const formatCountdown = (seconds) => {
  const minutes = Math.floor(seconds / 60);

  const remaining = seconds % 60;

  return `${String(minutes).padStart(
    2,
    "0"
  )}:${String(remaining).padStart(2, "0")}`;
};