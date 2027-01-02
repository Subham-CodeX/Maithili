import api from "./api";

const BASE = "/admin/products";

export const getModerationStats =
  async (signal) => {
    const response = await api.get(
      `${BASE}/stats`,
      { signal }
    );

    return response.data.data;
  };

export const getModerationProducts =
  async (params = {}, signal) => {
    const response = await api.get(
      BASE,
      { params, signal }
    );

    return response.data.data;
  };

export const getModerationProduct =
  async (productId, signal) => {
    const response = await api.get(
      `${BASE}/${productId}`,
      { signal }
    );

    return response.data.data;
  };

export const getModerationHistory =
  async (
    productId,
    params = {},
    signal
  ) => {
    const response = await api.get(
      `${BASE}/${productId}/history`,
      { params, signal }
    );

    return response.data.data;
  };

export const approveProduct =
  async (
    productId,
    expectedVersion
  ) => {
    const response = await api.post(
      `${BASE}/${productId}/approve`,
      { expectedVersion }
    );

    return response.data.data;
  };

export const rejectProduct =
  async (
    productId,
    expectedVersion,
    reason
  ) => {
    const response = await api.post(
      `${BASE}/${productId}/reject`,
      {
        expectedVersion,
        reason: reason.trim(),
      }
    );

    return response.data.data;
  };

export const getModerationError =
  (error) => {
    if (
      error.response?.status === 409
    ) {
      return (
        "This product has changed or " +
        "has already been reviewed. " +
        "Refresh before continuing."
      );
    }

    if (
      error.code === "ECONNABORTED"
    ) {
      return (
        "The request timed out. " +
        "Refresh to verify the latest status."
      );
    }

    return (
      error.response?.data?.message ||
      error.message ||
      "Something went wrong."
    );
  };
