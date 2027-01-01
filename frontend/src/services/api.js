import axios from "axios";

const BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const config = {
  baseURL: BASE_URL,

  withCredentials: true,

  timeout: 15000,

  headers: {
    "Content-Type": "application/json",
  },
};

const api = axios.create(config);

const refreshClient = axios.create(config);

export const AUTH_EXPIRED_EVENT =
  "maithili:auth-expired";

let refreshPromise = null;
let authGeneration = 0;

export const invalidateAuthRequests = () => {
  authGeneration += 1;
};

api.interceptors.request.use(
  (request) => {
    request._authGeneration = authGeneration;

    return request;
  }
);

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    const status = error.response?.status;

    if (!originalRequest) {
      return Promise.reject(error);
    }

    if (
      status !== 401 ||
      originalRequest._retry ||
      originalRequest.skipAuthRefresh ||
      originalRequest._authGeneration !==
        authGeneration
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const requestGeneration =
      originalRequest._authGeneration;

    try {

      if (!refreshPromise) {
        refreshPromise = refreshClient
          .post("/auth/refresh", {})
          .finally(() => {
            refreshPromise = null;
          });
      }

      await refreshPromise;

      if (
        requestGeneration !== authGeneration
      ) {
        return Promise.reject(error);
      }

      return api(originalRequest);
    } catch (refreshError) {
      const refreshStatus =
        refreshError.response?.status;

      if (
        requestGeneration === authGeneration &&
        [401, 403].includes(refreshStatus)
      ) {
        invalidateAuthRequests();

        window.dispatchEvent(
          new Event(AUTH_EXPIRED_EVENT)
        );
      }

      return Promise.reject(refreshError);
    }
  }
);

export const waitForAuthRefresh = async () => {
  if (refreshPromise) {
    try {
      await refreshPromise;
    } catch {
      // Authentication operation may continue.
    }
  }
};

export default api;