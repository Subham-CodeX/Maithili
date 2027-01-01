import { useRef } from "react";

const OTPInput = ({
  value = "",
  onChange,
  length = 6,
  error,
  disabled = false,
}) => {
  const inputsRef = useRef([]);

  const digits = Array.from(
    { length },

    (_, index) =>
      value[index] || ""
  );

  const focusInput = (index) => {
    inputsRef.current[index]?.focus();

    inputsRef.current[index]?.select();
  };


  const insertDigits = (text, index) => {
    const clean = text.replace(/\D/g, "");

    if (!clean) {
      return;
    }

    const next = [...digits];

    const start = Math.min(
      index,
      value.length
    );

    clean
      .slice(0, length - start)
      .split("")
      .forEach((digit, offset) => {
        next[start + offset] = digit;
      });

    const result = next.join("");

    onChange(
      result.slice(0, length)
    );

    focusInput(
      Math.min(
        start + clean.length,
        length - 1
      )
    );
  };


  const handleChange = (
    event,
    index
  ) => {
    const input = event.target.value;

    if (!input) {
      onChange(
        value.slice(0, index)
      );

      return;
    }

    insertDigits(input, index);
  };


  const handleKeyDown = (
    event,
    index
  ) => {
    if (event.key === "Backspace") {
      event.preventDefault();

      const target = digits[index]
        ? index
        : Math.max(index - 1, 0);

      onChange(
        value.slice(0, target)
      );

      focusInput(target);
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();

      focusInput(
        Math.max(index - 1, 0)
      );
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();

      focusInput(
        Math.min(index + 1, length - 1)
      );
    }
  };

  const handlePaste = (
    event,
    index
  ) => {
    event.preventDefault();

    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "");

    insertDigits(
      pasted,

      pasted.length >= length
        ? 0
        : index
    );
  };

  return (
    <div className="auth-field">
      <div
        className="auth-otp-group"
        role="group"
        aria-label="Verification code"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(element) => {
              inputsRef.current[index] =
                element;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={
              index === 0
                ? "one-time-code"
                : "off"
            }
            aria-label={`OTP digit ${index + 1}`}
            aria-invalid={Boolean(error)}
            className={`auth-otp-input ${
              error
                ? "auth-otp-invalid"
                : ""
            }`}
            value={digit}
            disabled={disabled}
            onChange={(event) =>
              handleChange(event, index)
            }
            onKeyDown={(event) =>
              handleKeyDown(event, index)
            }
            onPaste={(event) =>
              handlePaste(event, index)
            }
            onFocus={(event) =>
              event.target.select()
            }
          />
        ))}
      </div>

      {error && (
        <span className="auth-field-error">
          {error}
        </span>
      )}
    </div>
  );
};

export default OTPInput;