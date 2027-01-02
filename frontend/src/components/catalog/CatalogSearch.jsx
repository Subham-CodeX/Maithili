import {
  useState,
} from "react";

import {
  Search,
  X,
} from "lucide-react";

export default function CatalogSearch({
  value = "",
  onSearch,
}) {
  const [draft, setDraft] =
    useState(value);

  const handleSubmit = (
    event
  ) => {
    event.preventDefault();

    onSearch(draft.trim());
  };

  const handleClear = () => {
    setDraft("");
    onSearch("");
  };

  return (
    <form
      className="pc-search"
      role="search"
      onSubmit={handleSubmit}
    >
      <Search
        size={21}
        aria-hidden="true"
      />

      <input
        type="search"
        aria-label="Search products"
        placeholder="Search sarees, fabrics, brands..."
        value={draft}
        maxLength={100}
        onChange={(event) =>
          setDraft(
            event.target.value
          )
        }
      />

      {draft && (
        <button
          type="button"
          className="pc-search-clear"
          aria-label="Clear search"
          onClick={handleClear}
        >
          <X size={18} />
        </button>
      )}

      <button
        type="submit"
        className="pc-primary-button"
      >
        Search
      </button>
    </form>
  );
}
