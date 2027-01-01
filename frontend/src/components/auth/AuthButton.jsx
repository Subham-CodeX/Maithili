import {
  LoaderCircle,
  ArrowRight,
} from "lucide-react";

const AuthButton = ({
  children,
  loading = false,
  loadingText = "Please wait...",
  disabled = false,
  showArrow = true,
  type = "submit",

  ...props
}) => {
  return (
    <button
      {...props}
      type={type}
      className="auth-submit-button"
      disabled={loading || disabled}
      aria-busy={loading}
    >
      {loading ? (
        <>
          <LoaderCircle
            size={20}
            className="auth-spinner"
          />

          {loadingText}
        </>
      ) : (
        <>
          {children}

          {showArrow && (
            <ArrowRight size={19} />
          )}
        </>
      )}
    </button>
  );
};

export default AuthButton;