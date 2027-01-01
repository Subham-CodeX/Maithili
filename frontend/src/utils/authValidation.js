export const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= 254 &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    email.trim()
  );


export const validatePassword = (password) => {
  if (typeof password !== "string") {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must contain at least 8 characters.";
  }

  if (
    new TextEncoder().encode(password).length > 72
  ) {
    return "Password must not exceed 72 bytes.";
  }

  if (!password.trim()) {
    return "Password cannot contain only spaces.";
  }

  return "";
};

export const getPasswordStrength = (password = "") => {
  const checks = [
    password.length >= 8,

    /[A-Z]/.test(password),

    /[a-z]/.test(password),

    /[0-9]/.test(password),

    /[^A-Za-z0-9\s]/.test(password),
  ];

  const score = checks.filter(Boolean).length;

  if (!password) {
    return {
      score: 0,
      label: "",
      color: "#DDD1BE",
    };
  }

  if (score <= 2 || password.length < 8) {
    return {
      score: Math.min(score, 2),
      label: "Weak",
      color: "#DC2626",
    };
  }

  if (score <= 4) {
    return {
      score,
      label: "Moderate",
      color: "#D97706",
    };
  }

  return {
    score,
    label: "Strong",
    color: "#15803D",
  };
};

export const validateLogin = (values) => {
  const errors = {};

  if (!isValidEmail(values.email)) {
    errors.email =
      "Enter a valid email address.";
  }

  if (!values.password) {
    errors.password =
      "Password is required.";
  }

  return errors;
};

export const validateRegister = (values) => {
  const errors = {};

  const name = values.name.trim();

  if (name.length < 2 || name.length > 80) {
    errors.name =
      "Name must contain 2 to 80 characters.";
  }

  if (!isValidEmail(values.email)) {
    errors.email =
      "Enter a valid email address.";
  }

  const passwordError =
    validatePassword(values.password);

  if (passwordError) {
    errors.password = passwordError;
  }

  if (
    values.password !== values.confirmPassword
  ) {
    errors.confirmPassword =
      "Passwords do not match.";
  }

  if (
    !["buyer", "seller"].includes(values.role)
  ) {
    errors.role =
      "Select a valid account type.";
  }

  if (!values.acceptTerms) {
    errors.acceptTerms =
      "You must accept the terms and conditions.";
  }

  return errors;
};

export const isValidOTP = (otp) =>
  /^\d{6}$/.test(otp);



export const validateResetPassword = (values) => {
  const errors = {};

  if (!isValidEmail(values.email)) {
    errors.email =
      "Enter a valid email address.";
  }

  if (!isValidOTP(values.otp)) {
    errors.otp =
      "Enter the six-digit verification code.";
  }

  const passwordError =
    validatePassword(values.newPassword);

  if (passwordError) {
    errors.newPassword = passwordError;
  }

  if (
    values.newPassword !==
    values.confirmPassword
  ) {
    errors.confirmPassword =
      "Passwords do not match.";
  }

  return errors;
};