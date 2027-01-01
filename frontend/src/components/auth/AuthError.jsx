import {
  CircleAlert,
} from "lucide-react";

const AuthError = ({ error }) => {
  if (!error) {
    return null;
  }

  const message =
    typeof error === "string"
      ? error
      : error.message;

  const details = Array.isArray(
    error.details
  )
    ? error.details
    : [];

  return (
    <div
      className="auth-error-alert"
      role="alert"
    >
      <CircleAlert size={20} />

      <div>
        <p>
          {message ||
            "Something went wrong."}
        </p>

        {details.length > 0 && (
          <ul>
            {details.map(
              (detail, index) => (
                <li key={index}>
                  {typeof detail === "string"
                    ? detail
                    : detail.message ||
                      detail.msg}
                </li>
              )
            )}
          </ul>
        )}
      </div>
    </div>
  );
};

export default AuthError;