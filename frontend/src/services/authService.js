import api, {
  invalidateAuthRequests,
  waitForAuthRefresh,
} from "./api";

const publicConfig = {
  skipAuthRefresh: true,
};

const authService = {

  async register(payload) {
    const response = await api.post(
      "/auth/register",
      payload,
      publicConfig
    );

    return response.data;
  },

  async verifyEmail(payload) {
    const response = await api.post(
      "/auth/verify-email",
      payload,
      publicConfig
    );

    return response.data;
  },

  async resendOTP(email) {
    const response = await api.post(
      "/auth/resend-otp",
      { email },
      publicConfig
    );

    return response.data;
  },

  async login(payload) {
    invalidateAuthRequests();

    await waitForAuthRefresh();

    const response = await api.post(
      "/auth/login",
      payload,
      publicConfig
    );

    return response.data;
  },

  async getMe() {
    const response = await api.get(
      "/auth/me"
    );

    return response.data;
  },

  async refresh() {
    const response = await api.post(
      "/auth/refresh",
      {},
      publicConfig
    );

    return response.data;
  },

  async logout() {
    invalidateAuthRequests();

    await waitForAuthRefresh();

    const response = await api.post(
      "/auth/logout",
      {},
      publicConfig
    );

    return response.data;
  },

  async forgotPassword(email) {
    const response = await api.post(
      "/auth/forgot-password",
      { email },
      publicConfig
    );

    return response.data;
  },

  async resetPassword(payload) {
    invalidateAuthRequests();

    await waitForAuthRefresh();

    const response = await api.post(
      "/auth/reset-password",
      payload,
      publicConfig
    );

    return response.data;
  },

  async updateProfile(payload) {
    const response = await api.patch(
      "/auth/profile",
      payload
    );

    return response.data;
  },

  async changePassword(payload) {
    const response = await api.patch(
      "/auth/change-password",
      payload
    );

    invalidateAuthRequests();

    return response.data;
  },

  async getSessions() {
    const response = await api.get(
      "/auth/sessions"
    );

    return response.data;
  },

  async revokeSession(sessionId) {
    const response = await api.delete(
      `/auth/sessions/${sessionId}`
    );

    return response.data;
  },

  async logoutAll() {
    invalidateAuthRequests();

    await waitForAuthRefresh();

    const response = await api.post(
      "/auth/logout-all",
      {},
      publicConfig
    );

    return response.data;
  },
};

export default authService;