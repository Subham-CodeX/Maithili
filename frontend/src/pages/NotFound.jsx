import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">

      <h1 className="font-display text-8xl text-primary">

        404

      </h1>

      <h2 className="mt-4 font-display text-3xl text-primary">

        Page Not Found

      </h2>

      <p className="mt-4 text-sm text-muted">

        The page you are looking for does not exist.

      </p>

      <Link
        to="/"
        className="btn-primary mt-8"
      >

        Return to Homepage

      </Link>

    </section>
  );
}