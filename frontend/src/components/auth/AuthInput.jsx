import { useId } from "react";

const AuthInput = ({
  label,
  icon: Icon,
  error,
  rightElement,
  id,

  ...props
}) => {
  const generatedId = useId();

  const inputId = id || generatedId;

  return (
    <div className="auth-field">
      {label && (
        <label
          htmlFor={inputId}
          className="auth-label"
        >
          {label}

          {props.required && (
            <span className="auth-required">
              *
            </span>
          )}
        </label>
      )}

      <div
        className={`auth-input-wrapper ${
          error ? "auth-input-invalid" : ""
        }`}
      >
        {Icon && (
          <Icon
            size={19}
            className="auth-input-icon"
            aria-hidden="true"
          />
        )}

        <input
          {...props}
          id={inputId}
          className="auth-input"
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${inputId}-error`
              : undefined
          }
        />

        {rightElement}
      </div>

      {error && (
        <span
          id={`${inputId}-error`}
          className="auth-field-error"
        >
          {error}
        </span>
      )}
    </div>
  );
};

export default AuthInput;