import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  initializeAuth,
  loginUser,
  logoutUser,
  clearAuthError,
  clearAuthentication,
  retryInitialization,
} from "../features/auth/authSlice";

const useAuth = () => {
  const dispatch = useDispatch();

  const auth = useSelector(
    (state) => state.auth
  );

  return {
    ...auth,

    isAuthenticated:
      auth.status === "authenticated" &&
      Boolean(auth.user),

    isAdmin:
      auth.user?.role === "admin",

    isSeller:
      auth.user?.role === "seller",

    isBuyer:
      auth.user?.role === "buyer",

    login: (payload) =>
      dispatch(loginUser(payload)).unwrap(),

    logout: () =>
      dispatch(logoutUser()).unwrap(),

    initialize: () =>
      dispatch(initializeAuth()).unwrap(),

    clearError: () =>
      dispatch(clearAuthError()),

    clearSession: () =>
      dispatch(clearAuthentication()),

    retrySession: () => {
      dispatch(retryInitialization());

      return dispatch(
        initializeAuth()
      ).unwrap();
    },
  };
};

export default useAuth;