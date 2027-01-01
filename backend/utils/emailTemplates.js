import {
  authConfig,
} from "../config/authConfig.js";

const escapeHtml = (value = "") => {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const baseTemplate = ({
  title,
  content,
}) => {
  return `
    <!DOCTYPE html>

    <html lang="en">

      <head>
        <meta charset="UTF-8">

        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        >
      </head>

      <body style="
        margin:0;
        padding:24px 12px;
        background:#FFF8E7;
        font-family:Arial,sans-serif;
        color:#251C1E;
      ">

        <div style="
          max-width:600px;
          margin:auto;
          background:#FFFFFF;
          border:1px solid #D4AF37;
          border-radius:12px;
          overflow:hidden;
        ">

          <div style="
            background:#650F28;
            padding:32px 20px;
            text-align:center;
          ">

            <h1 style="
              color:#D4AF37;
              font-size:36px;
              margin:0;
            ">
              মৈথিলী
            </h1>

            <p style="
              color:#D4AF37;
              letter-spacing:5px;
              font-size:15px;
              margin:10px 0;
            ">
              MAITHILI
            </p>

            <p style="
              color:#FFF8E7;
              font-size:11px;
              letter-spacing:2px;
            ">
              WOVEN WITH GRACE
            </p>

          </div>

          <div style="
            padding:32px 24px;
            line-height:1.8;
          ">

            <h2 style="
              color:#650F28;
              margin-top:0;
            ">
              ${escapeHtml(title)}
            </h2>

            ${content}

          </div>

          <div style="
            background:#FFF8E7;
            border-top:1px solid #D4AF37;
            padding:20px;
            text-align:center;
            font-size:12px;
            color:#78696D;
          ">

            &copy; ${new Date().getFullYear()}
            Maithili

            <br>

            Tradition Woven in Elegance

          </div>

        </div>

      </body>

    </html>
  `;
};


const otpBlock = (otp) => `
  <div style="
    margin:25px 0;
    padding:24px;
    background:#FFF8E7;
    border:1px solid #D4AF37;
    border-radius:8px;
    text-align:center;
  ">

    <div style="
      font-size:34px;
      font-weight:bold;
      letter-spacing:8px;
      color:#650F28;
    ">
      ${escapeHtml(otp)}
    </div>

    <p style="
      font-size:13px;
      color:#78696D;
      margin-bottom:0;
    ">
      Valid for
      ${authConfig.otpExpiresMinutes}
      minutes
    </p>

  </div>
`;


export const verificationEmailTemplate =
  ({
    name,
    otp,
  }) => {
    return baseTemplate({
      title: "Verify Your Email",

      content: `
        <p>
          Namaste,
          <strong>${escapeHtml(name)}</strong>!
        </p>

        <p>
          Welcome to Maithili. Use the
          verification code below to
          complete your registration.
        </p>

        ${otpBlock(otp)}

        <p>
          Never share this verification
          code with anyone.
        </p>

        <p>
          If you did not request this
          code, you can ignore this email.
        </p>
      `,
    });
  };


export const passwordResetEmailTemplate =
  ({
    name,
    otp,
  }) => {
    return baseTemplate({
      title: "Reset Your Password",

      content: `
        <p>
          Hello,
          <strong>${escapeHtml(name)}</strong>.
        </p>

        <p>
          We received a request to reset
          your Maithili account password.
        </p>

        ${otpBlock(otp)}

        <p>
          Enter this code on the password
          reset page to continue.
        </p>

        <p>
          If you did not request a password
          reset, ignore this email.
        </p>
      `,
    });
  };


export const passwordChangedEmailTemplate =
  ({
    name,
  }) => {
    return baseTemplate({
      title: "Password Changed",

      content: `
        <p>
          Hello,
          <strong>${escapeHtml(name)}</strong>.
        </p>

        <p>
          Your Maithili account password
          has been successfully changed.
        </p>

        <p>
          If you did not make this change,
          please reset your password
          immediately and contact support.
        </p>
      `,
    });
  };