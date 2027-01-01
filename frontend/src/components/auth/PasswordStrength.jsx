import {
  getPasswordStrength,
} from "../../utils/authValidation";

const PasswordStrength = ({
  password = "",
}) => {
  const strength =
    getPasswordStrength(password);

  if (!password) {
    return null;
  }

  return (
    <div className="auth-password-strength">
      <div
        className="auth-strength-bars"
        aria-hidden="true"
      >
        {Array.from(
          { length: 5 },

          (_, index) => (
            <span
              key={index}
              style={{
                backgroundColor:
                  index < strength.score
                    ? strength.color
                    : "#E8DFD1",
              }}
            />
          )
        )}
      </div>

      <div className="auth-strength-info">
        <span>Password strength</span>

        <strong
          style={{
            color: strength.color,
          }}
        >
          {strength.label}
        </strong>
      </div>

      <p>
        Use a long, unique password.
        A mixture of letters, numbers and
        symbols can improve its strength.
      </p>
    </div>
  );
};

export default PasswordStrength;