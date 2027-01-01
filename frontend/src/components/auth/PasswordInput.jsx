import { useState } from "react";

import {
  LockKeyhole,
  Eye,
  EyeOff,
} from "lucide-react";

import AuthInput from "./AuthInput";

const PasswordInput = ({
  label = "Password",

  ...props
}) => {
  const [visible, setVisible] =
    useState(false);

  return (
    <AuthInput
      {...props}
      label={label}
      icon={LockKeyhole}
      type={
        visible
          ? "text"
          : "password"
      }
      rightElement={
        <button
          type="button"
          className="auth-password-toggle"
          aria-label={
            visible
              ? "Hide password"
              : "Show password"
          }
          aria-pressed={visible}
          onClick={() =>
            setVisible(
              (previous) => !previous
            )
          }
        >
          {visible ? (
            <EyeOff size={19} />
          ) : (
            <Eye size={19} />
          )}
        </button>
      }
    />
  );
};

export default PasswordInput;