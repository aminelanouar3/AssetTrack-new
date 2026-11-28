
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LoaderCircle,
  Pencil,
  Trash2,
  Tags,
  FolderOpen,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import api from "../services/api";
import "./Equipment.css";

const ITEMS_PER_PAGE = 10;

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showFormModal, setShowFormModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [editingCategory, setEditingCategory] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/categories");

      setCategories(response.data.categories || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Impossible de charger les catégories."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) return categories;

    return categories.filter((category) =>
      `${category.name} ${category.description || ""}`
        .toLowerCase()
        .includes(value)
    );
  }, [categories, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / ITEMS_PER_PAGE)
  );

  const paginatedCategories = filteredCategories.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm({ name: "", description: "" });
    setError("");
    setShowFormModal(true);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    setForm({
      name: category.name || "",
      description: category.description || "",
    });
    setError("");
    setShowFormModal(true);
  };

  const closeFormModal = () => {
    if (submitting) return;
    setShowFormModal(false);
    setEditingCategory(null);
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = form.name.trim();
    const description = form.description.trim();

    if (!name) {
      setError("Le nom de la catégorie est obligatoire.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      if (editingCategory) {
        await api.put(`/categories/${editingCategory._id}`, {
          name,
          description,
        });

        setSuccess("Catégorie modifiée avec succès.");
      } else {
        await api.post("/categories", {
          name,
          description,
        });

        setSuccess("Catégorie ajoutée avec succès.");
      }

      setShowFormModal(false);
      setEditingCategory(null);
      setForm({ name: "", description: "" });

      await loadCategories();
      setPage(1);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Une erreur est survenue lors de l'enregistrement."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteModal = (category) => {
    setSelectedCategory(category);
    setError("");
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!selectedCategory) return;

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      await api.delete(`/categories/${selectedCategory._id}`);

      setShowDeleteModal(false);
      setSelectedCategory(null);

      setSuccess("Catégorie supprimée avec succès.");

      await loadCategories();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Impossible de supprimer cette catégorie."
      );
      setShowDeleteModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="equipment-page">
      <div className="equipment-heading">
        <div>
          <span className="equipment-eyebrow">
            GESTION DES RESSOURCES
          </span>
          <h1>Catégories</h1>
          <p>Organisez et gérez les catégories de vos équipements.</p>
        </div>

        <button
          className="equipment-primary-btn"
          onClick={openCreateModal}
        >
          <Plus size={17} />
          Ajouter une catégorie
        </button>
      </div>

      {error && !showFormModal && !showDeleteModal && (
        <div className="equipment-alert">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="equipment-success">
          <CheckCircle2 size={17} />
          {success}
          <button
            onClick={() => setSuccess("")}
            style={{
              marginLeft: "auto",
              border: 0,
              background: "transparent",
              cursor: "pointer",
              color: "inherit",
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="equipment-summary">
        <div className="equipment-summary-icon">
          <Tags size={22} />
        </div>
        <div>
          <span>Total des catégories</span>
          <strong>{categories.length}</strong>
        </div>
      </div>

      <div className="equipment-toolbar">
        <div className="equipment-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Rechercher une catégorie..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </div>

        <button
          className="equipment-icon-btn"
          onClick={loadCategories}
          disabled={loading}
          title="Actualiser"
        >
          <RefreshCw
            size={17}
            className={loading ? "equipment-spinner" : ""}
          />
        </button>
      </div>

      <div className="equipment-table-card">
        <div className="equipment-table-header">
          <div>
            <h2>Liste des catégories</h2>
            <p>
              {filteredCategories.length} catégorie(s) trouvée(s)
            </p>
          </div>
        </div>

        <div className="equipment-table-wrapper">
          <table className="equipment-table">
            <thead>
              <tr>
                <th>Catégorie</th>
                <th>Description</th>
                <th>Date de création</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="4">
                    <div className="equipment-state">
                      <LoaderCircle
                        size={25}
                        className="equipment-spinner"
                      />
                      Chargement des catégories...
                    </div>
                  </td>
                </tr>
              ) : paginatedCategories.length === 0 ? (
                <tr>
                  <td colSpan="4">
                    <div className="equipment-state">
                      <FolderOpen size={30} />
                      <strong>Aucune catégorie trouvée</strong>
                      <span>
                        {search
                          ? "Essayez avec un autre terme de recherche."
                          : "Ajoutez votre première catégorie."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedCategories.map((category) => (
                  <tr key={category._id}>
                    <td>
                      <div className="equipment-name-cell">
                        <div className="equipment-item-icon">
                          <Tags size={18} />
                        </div>
                        <div>
                          <strong>{category.name}</strong>
                          <span>
                            ID : {category._id.slice(-8)}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      {category.description || (
                        <span className="equipment-muted">
                          Aucune description
                        </span>
                      )}
                    </td>

                    <td>
                      {category.createdAt
                        ? new Date(category.createdAt).toLocaleDateString(
                            "fr-FR"
                          )
                        : "—"}
                    </td>

                    <td>
                      <div className="equipment-actions">
                        <button
                          title="Modifier"
                          onClick={() => openEditModal(category)}
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          className="equipment-delete-action"
                          title="Supprimer"
                          onClick={() => openDeleteModal(category)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filteredCategories.length > 0 && (
          <div className="equipment-pagination">
            <span>
              Page {page} sur {totalPages} — {filteredCategories.length} résultat(s)
            </span>

            <div>
              <button
                disabled={page === 1}
                onClick={() => setPage((previous) => previous - 1)}
              >
                <ChevronLeft size={16} />
              </button>

              <button
                disabled={page === totalPages}
                onClick={() => setPage((previous) => previous + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {showFormModal && (
        <div className="equipment-modal-overlay">
          <div className="equipment-modal equipment-form-modal">
            <div className="equipment-modal-header">
              <div>
                <h2>
                  {editingCategory
                    ? "Modifier la catégorie"
                    : "Ajouter une catégorie"}
                </h2>
                <p>
                  {editingCategory
                    ? "Modifiez les informations de cette catégorie."
                    : "Remplissez les informations de la nouvelle catégorie."}
                </p>
              </div>

              <button onClick={closeFormModal}>
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="equipment-alert">
                <AlertCircle size={17} />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="equipment-form-grid">
                <label className="equipment-full-field">
                  Nom de la catégorie *
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    placeholder="Exemple : Informatique"
                    maxLength={100}
                    required
                  />
                </label>

                <label className="equipment-full-field">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Description de la catégorie..."
                    rows={4}
                  />
                </label>
              </div>

              <div className="equipment-modal-footer">
                <button
                  type="button"
                  className="equipment-secondary-btn"
                  onClick={closeFormModal}
                  disabled={submitting}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="equipment-primary-btn"
                  disabled={submitting}
                >
                  {submitting ? (
                    <LoaderCircle
                      size={16}
                      className="equipment-spinner"
                    />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}

                  {editingCategory ? "Enregistrer" : "Ajouter"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && selectedCategory && (
        <div className="equipment-modal-overlay">
          <div className="equipment-modal delete-confirm-modal">
            <div className="equipment-modal-header">
              <div>
                <h2>Supprimer la catégorie</h2>
                <p>Confirmation de suppression</p>
              </div>

              <button
                onClick={() => setShowDeleteModal(false)}
                disabled={submitting}
              >
                <X size={18} />
              </button>
            </div>

            <div className="delete-confirm-content">
              <div className="delete-confirm-icon">
                <AlertTriangle size={25} />
              </div>

              <p>
                Voulez-vous vraiment supprimer cette catégorie ?
              </p>

              <strong>{selectedCategory.name}</strong>

              <p className="equipment-muted">
                Cette action ne pourra pas être annulée.
              </p>
            </div>

            <div className="equipment-modal-footer">
              <button
                className="equipment-secondary-btn"
                onClick={() => setShowDeleteModal(false)}
                disabled={submitting}
              >
                Annuler
              </button>

              <button
                className="equipment-primary-btn delete-confirm-btn"
                onClick={handleDelete}
                disabled={submitting}
              >
                {submitting ? (
                  <LoaderCircle
                    size={16}
                    className="equipment-spinner"
                  />
                ) : (
                  <Trash2 size={16} />
                )}
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
