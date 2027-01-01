import { useEffect } from "react";

import {
  useDispatch,
} from "react-redux";

import {
  initializeAuth,
  clearAuthentication,
} from "../../features/auth/authSlice";

import {
  AUTH_EXPIRED_EVENT,
} from "../../services/api";

const AuthInitializer = ({
  children,
}) => {
  const dispatch = useDispatch();

  useEffect(() => {
    const handleAuthExpired = () => {
      dispatch(
        clearAuthentication()
      );
    };

    window.addEventListener(
      AUTH_EXPIRED_EVENT,

      handleAuthExpired
    );

    dispatch(initializeAuth());

    return () => {
      window.removeEventListener(
        AUTH_EXPIRED_EVENT,

        handleAuthExpired
      );
    };
  }, [dispatch]);

  return children;
};

export default AuthInitializer;