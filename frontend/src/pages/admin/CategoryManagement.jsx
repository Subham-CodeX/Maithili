import {
  useEffect,
  useState,
} from "react";

import {
  Layers,
  FolderTree,
  CircleCheck,
  Star,
  Search,
  Plus,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
} from "lucide-react";

import CategoryForm from "../../components/admin/catalog/CategoryForm";
import CategoryTable from "../../components/admin/catalog/CategoryTable";

import {
  getCatalogStats,
  getCatalogItems,
  getAllCategories,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
  getCatalogError,
} from "../../services/categoryService";

import "../../styles/catalog-admin.css";

const initialStats = {
  totalCategories: 0,
  totalSubcategories: 0,
  activeCategories: 0,
  featuredCategories: 0,
};

const initialPagination = {
  page: 1,
  total: 0,
  totalPages: 1,
  limit: 10,
};

export default function CategoryManagement() {
  const [type, setType] =
    useState("category");

  const [items, setItems] =
    useState([]);

  const [categories, setCategories] =
    useState([]);

  const [stats, setStats] =
    useState(initialStats);

  const [pagination, setPagination] =
    useState(initialPagination);

  const [search, setSearch] =
    useState("");

  const [status, setStatus] =
    useState("all");

  const [parentCategory, setParentCategory] =
    useState("");

  const [page, setPage] =
    useState(1);

  const [limit, setLimit] =
    useState(10);

  const [revision, setRevision] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [form, setForm] =
    useState(null);

  const [formError, setFormError] =
    useState("");

  const isSubcategory =
    type === "subcategory";

  const resource = isSubcategory
    ? "Subcategory"
    : "Category";

  const refresh = () => {
    setRevision(
      (previous) => previous + 1
    );
  };


  useEffect(() => {
    const controller =
      new AbortController();

    const loadMetadata = async () => {
      try {
        const [nextStats, nextCategories] =
          await Promise.all([
            getCatalogStats(
              controller.signal
            ),

            getAllCategories(
              controller.signal
            ),
          ]);

        if (!controller.signal.aborted) {
          setStats(nextStats);

          setCategories(nextCategories);
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(
            getCatalogError(requestError)
          );
        }
      }
    };

    loadMetadata();

    return () => controller.abort();

  }, [revision]);

  useEffect(() => {
    const controller =
      new AbortController();

    const timeout = setTimeout(
      async () => {
        setLoading(true);

        setError("");

        try {
          const params = {
            page,
            limit,
            search,
            status,
          };

          if (
            type === "subcategory" &&
            parentCategory
          ) {
            params.category =
              parentCategory;
          }

          const result =
            await getCatalogItems(
              type,
              params,
              controller.signal
            );

          if (!controller.signal.aborted) {
            if (
              page >
              result.pagination.totalPages
            ) {
              setPage(
                result.pagination.totalPages
              );

              return;
            }

            setItems(result.items);

            setPagination(
              result.pagination
            );
          }
        } catch (requestError) {
          if (!controller.signal.aborted) {
            setItems([]);

            setError(
              getCatalogError(requestError)
            );
          }
        } finally {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        }
      },
      250
    );

    return () => {
      clearTimeout(timeout);

      controller.abort();
    };

  }, [
    type,
    page,
    limit,
    search,
    status,
    parentCategory,
    revision,
  ]);


  const switchType = (nextType) => {
    if (nextType === type) return;

    setType(nextType);
    setPage(1);
    setSearch("");
    setStatus("all");
    setParentCategory("");
    setItems([]);
    setLoading(true);
    setForm(null);
    setMessage("");
    setError("");
  };

  const openCreate = () => {
    setFormError("");

    setForm({
      mode: "create",
      item: null,
    });
  };

  const openEdit = (item) => {
    setFormError("");

    setForm({
      mode: "edit",
      item,
    });
  };

  const handleSave = async (data) => {
    if (busy || !form) return;

    setBusy(true);

    setFormError("");

    setMessage("");

    try {
      const result =
        form.mode === "edit"
          ? await updateCatalogItem(
              type,
              form.item._id,
              data
            )
          : await createCatalogItem(
              type,
              data
            );

      setMessage(result.message);

      setForm(null);

      refresh();
    } catch (requestError) {
      setFormError(
        getCatalogError(requestError)
      );
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (item) => {
    if (busy) return;

    const action = item.isActive
      ? "Deactivate"
      : "Activate";

    const confirmed = window.confirm(
      `${action} "${item.name}"?${
        item.isActive
          ? "\nAssociated products may become hidden from buyers."
          : ""
      }`
    );

    if (!confirmed) return;

    setBusy(true);

    setError("");

    setMessage("");

    try {
      const result =
        await updateCatalogItem(
          type,
          item._id,
          {
            isActive: !item.isActive,
          }
        );

      setMessage(result.message);

      refresh();
    } catch (requestError) {
      setError(
        getCatalogError(requestError)
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (item) => {
    if (busy || item.isActive) return;

    const confirmed = window.confirm(
      `Permanently delete "${item.name}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setBusy(true);

    setError("");

    setMessage("");

    try {
      const result =
        await deleteCatalogItem(
          type,
          item._id
        );

      setMessage(result.message);

      refresh();
    } catch (requestError) {
      setError(
        getCatalogError(requestError)
      );
    } finally {
      setBusy(false);
    }
  };

  const viewSubcategories = (item) => {
    setType("subcategory");

    setParentCategory(item._id);
    setPage(1);
    setSearch("");
    setStatus("all");
    setItems([]);
    setLoading(true);
    setForm(null);
  };

  const statCards = [
    {
      label: "Total Categories",
      value: stats.totalCategories,
      icon: Layers,
    },
    {
      label: "Subcategories",
      value: stats.totalSubcategories,
      icon: FolderTree,
    },
    {
      label: "Active Categories",
      value: stats.activeCategories,
      icon: CircleCheck,
    },
    {
      label: "Featured Categories",
      value: stats.featuredCategories,
      icon: Star,
    },
  ];

  return (
    <section className="catalog-admin">

      <header className="catalog-page-header">

        <div>

          <span className="catalog-eyebrow">
            MAITHILI ADMINISTRATION
          </span>

          <h1>Catalog Management</h1>

          <p>
            Organize and manage your marketplace
            categories and collections.
          </p>

        </div>

        <button
          type="button"
          className="catalog-button catalog-primary"
          onClick={openCreate}
          disabled={busy}
        >
          <Plus size={19} />

          Add {resource}
        </button>

      </header>

      <div className="catalog-stats-grid">

        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              className="catalog-stat-card"
              key={card.label}
            >

              <div className="catalog-stat-icon">
                <Icon size={23} />
              </div>

              <span>{card.label}</span>

              <strong>
                {card.value ?? 0}
              </strong>

            </article>
          );
        })}

      </div>

      <div className="catalog-tabs">

        <button
          type="button"
          className={
            type === "category"
              ? "selected"
              : ""
          }
          onClick={() =>
            switchType("category")
          }
          disabled={busy}
        >
          <Layers size={18} />
          Categories
        </button>

        <button
          type="button"
          className={
            type === "subcategory"
              ? "selected"
              : ""
          }
          onClick={() =>
            switchType("subcategory")
          }
          disabled={busy}
        >
          <FolderTree size={18} />
          Subcategories
        </button>

      </div>

      {message && (
        <div
          className="catalog-success"
          role="status"
        >
          {message}
        </div>
      )}

      {error && (
        <div
          className="catalog-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {form && (
        <CategoryForm
          key={`${type}-${form.item?._id || "new"}`}
          type={type}
          item={form.item}
          categories={categories}
          initialCategory={parentCategory}
          saving={busy}
          error={formError}
          onSubmit={handleSave}
          onClose={() => setForm(null)}
        />
      )}

      <div className="catalog-content-card">

        <div className="catalog-toolbar">

          <div className="catalog-search">

            <Search size={19} />

            <input
              type="search"
              placeholder={`Search ${isSubcategory
                ? "subcategories"
                : "categories"}...`}
              aria-label="Search catalog"
              value={search}
              maxLength={100}
              onChange={(event) => {
                setSearch(event.target.value);

                setPage(1);

                setLoading(true);
              }}
            />

          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);

              setPage(1);

              setLoading(true);
            }}
          >
            <option value="all">
              All statuses
            </option>

            <option value="active">
              Active
            </option>

            <option value="inactive">
              Inactive
            </option>

            <option value="featured">
              Featured
            </option>
          </select>

          {isSubcategory && (
            <select
              aria-label="Filter parent category"
              value={parentCategory}
              onChange={(event) => {
                setParentCategory(
                  event.target.value
                );

                setPage(1);

                setLoading(true);
              }}
            >

              <option value="">
                All categories
              </option>

              {categories.map((category) => (
                <option
                  key={category._id}
                  value={category._id}
                >
                  {category.name}
                </option>
              ))}

            </select>
          )}

          <button
            type="button"
            className="catalog-button catalog-secondary"
            onClick={refresh}
            disabled={busy || loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

        </div>

        {loading ? (
          <div
            className="catalog-loading"
            role="status"
          >

            <LoaderCircle
              size={30}
              className="catalog-spin"
            />

            <p>Loading catalog...</p>

          </div>
        ) : (
          <CategoryTable
            items={items}
            type={type}
            busy={busy || Boolean(form)}
            onEdit={openEdit}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onViewSubcategories={
              viewSubcategories
            }
          />
        )}

        <footer className="catalog-pagination">

          <span>
            {pagination.total} records
          </span>

          <select
            aria-label="Records per page"
            value={limit}
            onChange={(event) => {
              setLimit(
                Number(event.target.value)
              );

              setPage(1);

              setLoading(true);
            }}
          >
            <option value={10}>
              10 per page
            </option>

            <option value={20}>
              20 per page
            </option>

            <option value={50}>
              50 per page
            </option>
          </select>

          <div className="catalog-page-controls">

            <button
              type="button"
              className="catalog-icon-button"
              disabled={page <= 1 || loading}
              onClick={() => {
                setPage((previous) =>
                  Math.max(1, previous - 1)
                );

                setLoading(true);
              }}
              aria-label="Previous page"
            >
              <ChevronLeft size={20} />
            </button>

            <span>
              {page} / {pagination.totalPages}
            </span>

            <button
              type="button"
              className="catalog-icon-button"
              disabled={
                page >= pagination.totalPages ||
                loading
              }
              onClick={() => {
                setPage((previous) =>
                  previous + 1
                );

                setLoading(true);
              }}
              aria-label="Next page"
            >
              <ChevronRight size={20} />
            </button>

          </div>

        </footer>

      </div>

    </section>
  );
}