import { Navigate } from "react-router-dom";

import useAuth from "../hooks/useAuth";

import {
  getRoleRedirect,
} from "../utils/authUtils";

export default function AccountRedirect() {
  const { user } = useAuth();

  return (
    <Navigate
      to={getRoleRedirect(user?.role)}
      replace
    />
  );
}