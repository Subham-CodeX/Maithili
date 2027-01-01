import { Link } from "react-router-dom";

import { Sparkles } from "lucide-react";

export default function ComingSoon({
  title = "Coming Soon",
}) {
  return (
    <section className="site-container flex min-h-[65vh] flex-col items-center justify-center py-20 text-center">

      <Sparkles
        size={42}
        strokeWidth={1.3}
        className="text-gold-dark"
      />

      <h1 className="section-title mt-6">

        {title}

      </h1>

      <p className="mt-5 max-w-md text-sm leading-7 text-muted">

        This module is currently under development
        and will be available in an upcoming stage.

      </p>

      <Link
        to="/"
        className="btn-primary mt-7"
      >

        Back to Home

      </Link>

    </section>
  );
}