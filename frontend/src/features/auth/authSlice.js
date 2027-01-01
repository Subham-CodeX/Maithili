import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import authService from "../../services/authService";

import {
  getAuthError,
} from "../../utils/authUtils";


const initialState = {
  user: null,
  sessionId: null,
  status: "idle",
  loading: false,
  initialized: false,
  error: null,
  activeRequestId: null,
};

export const initializeAuth = createAsyncThunk(
  "auth/initialize",

  async (_, { rejectWithValue }) => {
    try {
      return await authService.getMe();
    } catch (error) {
      return rejectWithValue(
        getAuthError(error)
      );
    }
  },

  {
    condition: (_, { getState }) => {
      const auth = getState().auth;

      return (
        !auth.loading &&
        !auth.initialized
      );
    },
  }
);

export const loginUser = createAsyncThunk(
  "auth/login",

  async (payload, { rejectWithValue }) => {
    try {
      return await authService.login(payload);
    } catch (error) {
      return rejectWithValue(
        getAuthError(error)
      );
    }
  },

  {
    condition: (_, { getState }) =>
      !getState().auth.loading,
  }
);

export const logoutUser = createAsyncThunk(
  "auth/logout",

  async (_, { rejectWithValue }) => {
    try {
      return await authService.logout();
    } catch (error) {
      return rejectWithValue(
        getAuthError(error)
      );
    }
  },

  {
    condition: (_, { getState }) =>
      !getState().auth.loading,
  }
);

const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    clearAuthError(state) {
      state.error = null;
    },

    clearAuthentication(state) {
      state.user = null;
      state.sessionId = null;
      state.status = "unauthenticated";
      state.loading = false;
      state.initialized = true;
      state.error = null;
      state.activeRequestId = null;
    },

    setAuthUser(state, action) {
      state.user = action.payload;

      state.status = action.payload
        ? "authenticated"
        : "unauthenticated";
    },

    retryInitialization(state) {
      state.initialized = false;

      state.error = null;

      state.status = "idle";
    },
  },

  extraReducers: (builder) => {
    builder

      .addCase(
        initializeAuth.pending,
        (state, action) => {
          state.loading = true;

          state.status = "loading";

          state.error = null;

          state.activeRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        initializeAuth.fulfilled,
        (state, action) => {
          if (
            state.activeRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.user =
            action.payload.data.user;

          state.sessionId =
            action.payload.data.sessionId;

          state.loading = false;

          state.initialized = true;

          state.status = "authenticated";

          state.activeRequestId = null;
        }
      )

      .addCase(
        initializeAuth.rejected,
        (state, action) => {
          if (
            state.activeRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.loading = false;

          state.initialized = true;

          state.user = null;

          state.sessionId = null;

          state.activeRequestId = null;

          const status =
            action.payload?.status;

          if ([401, 403].includes(status)) {
            state.status = "unauthenticated";

            state.error = null;
          } else {
            state.status = "unavailable";

            state.error = action.payload;
          }
        }
      )

      .addCase(
        loginUser.pending,
        (state, action) => {
          state.loading = true;

          state.error = null;

          state.activeRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        loginUser.fulfilled,
        (state, action) => {
          if (
            state.activeRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.user =
            action.payload.data.user;

          state.sessionId =
            action.payload.data.sessionId;

          state.loading = false;

          state.initialized = true;

          state.status = "authenticated";

          state.activeRequestId = null;
        }
      )

      .addCase(
        loginUser.rejected,
        (state, action) => {
          if (
            state.activeRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.loading = false;

          state.error = action.payload;

          state.activeRequestId = null;
        }
      )

      .addCase(
        logoutUser.pending,
        (state, action) => {
          state.loading = true;

          state.error = null;

          state.activeRequestId =
            action.meta.requestId;
        }
      )

      .addCase(
        logoutUser.fulfilled,
        (state, action) => {
          if (
            state.activeRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.user = null;
          state.sessionId = null;
          state.loading = false;
          state.initialized = true;
          state.status = "unauthenticated";
          state.activeRequestId = null;
        }
      )

      .addCase(
        logoutUser.rejected,
        (state, action) => {
          if (
            state.activeRequestId !==
            action.meta.requestId
          ) {
            return;
          }

          state.loading = false;

          state.error = action.payload;

          state.activeRequestId = null;
        }
      );
  },
});

export const {
  clearAuthError,
  clearAuthentication,
  setAuthUser,
  retryInitialization,
} = authSlice.actions;

export default authSlice.reducer;