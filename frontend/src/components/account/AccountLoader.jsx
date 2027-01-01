import { LoaderCircle } from "lucide-react";

export default function AccountLoader({
  message = "Preparing your account...",
}) {
  return (
    <div
      className="account-loader"
      role="status"
      aria-live="polite"
    >
      <LoaderCircle
        size={38}
        className="account-spinner"
      />

      <h2>মৈথিলী</h2>

      <p>{message}</p>
    </div>
  );
}