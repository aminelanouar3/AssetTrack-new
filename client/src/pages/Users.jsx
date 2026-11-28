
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
  UserCog,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Power,
  Eye,
  EyeOff
} from "lucide-react";

import api from "../services/api";
import "./Equipment.css";

const ITEMS_PER_PAGE = 10;

const EMPTY_FORM = {
  matricule: "",
  firstName: "",
  lastName: "",
  password: "",
  role: "technician"
};

const getUserId = (user) => user.id || user._id;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  });
};

export default function Users() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [statusUser, setStatusUser] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/users");

      setUsers(response.data.users || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Impossible de récupérer les utilisateurs."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const showSuccess = (message) => {
    setSuccess(message);
    setError("");

    setTimeout(() => {
      setSuccess("");
    }, 3500);
  };

  const filteredUsers = useMemo(() => {
    const value = search.toLowerCase().trim();

    if (!value) return users;

    return users.filter((user) => {
      return (
        user.matricule?.toLowerCase().includes(value) ||
        user.firstName?.toLowerCase().includes(value) ||
        user.lastName?.toLowerCase().includes(value) ||
        user.role?.toLowerCase().includes(value)
      );
    });
  }, [users, search]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / ITEMS_PER_PAGE)
  );

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const activeUsers = users.filter((user) => user.isActive).length;
  const inactiveUsers = users.length - activeUsers;
  const adminUsers = users.filter((user) => user.role === "admin").length;

  const openCreateModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (user) => {
    setEditingUser(user);

    setForm({
      matricule: user.matricule || "",
      firstName: user.firstName || "",
      lastName: user.lastName || "",
      password: "",
      role: user.role || "technician"
    });

    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingUser(null);
    setForm(EMPTY_FORM);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    if (name === "matricule") {
      setForm((prev) => ({
        ...prev,
        matricule: value.replace(/\D/g, "").slice(0, 8)
      }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!/^\d{8}$/.test(form.matricule)) {
      setError("Le matricule doit contenir exactement 8 chiffres.");
      return;
    }

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("Le prénom et le nom sont obligatoires.");
      return;
    }

    if (!editingUser && form.password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    try {
      setSaving(true);

      if (editingUser) {
        await api.put(`/users/${getUserId(editingUser)}`, {
          matricule: form.matricule,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          role: form.role
        });

        showSuccess("Utilisateur modifié avec succès.");
      } else {
        await api.post("/users", {
          matricule: form.matricule,
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          password: form.password,
          role: form.role
        });

        showSuccess("Utilisateur créé avec succès.");
      }

      setModalOpen(false);
      setEditingUser(null);
      setForm(EMPTY_FORM);

      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Une erreur est survenue lors de l'enregistrement."
      );
    } finally {
      setSaving(false);
    }
  };

  const openStatusConfirmation = (user) => {
    setStatusUser(user);
    setConfirmModalOpen(true);
  };

  const closeStatusConfirmation = () => {
    if (statusLoading) return;

    setConfirmModalOpen(false);
    setStatusUser(null);
  };

  const handleStatusChange = async () => {
    if (!statusUser) return;

    try {
      setStatusLoading(true);
      setError("");

      const newStatus = !statusUser.isActive;

      await api.patch(`/users/${getUserId(statusUser)}/status`, {
        isActive: newStatus
      });

      showSuccess(
        newStatus
          ? "Utilisateur activé avec succès."
          : "Utilisateur désactivé avec succès."
      );

      setConfirmModalOpen(false);
      setStatusUser(null);

      await loadUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Impossible de modifier le statut de cet utilisateur."
      );

      setConfirmModalOpen(false);
      setStatusUser(null);
    } finally {
      setStatusLoading(false);
    }
  };

  const openResetModal = (user) => {
    setResetUser(user);
    setNewPassword("");
    setShowPassword(false);
    setError("");
    setResetModalOpen(true);
  };

  const closeResetModal = () => {
    if (saving) return;

    setResetModalOpen(false);
    setResetUser(null);
    setNewPassword("");
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (newPassword.length < 8) {
      setError("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.patch(
        `/users/${getUserId(resetUser)}/reset-password`,
        { newPassword }
      );

      setResetModalOpen(false);
      setResetUser(null);
      setNewPassword("");

      showSuccess("Mot de passe réinitialisé avec succès.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Impossible de réinitialiser le mot de passe."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="equipment-page">

      {/* HEADER */}
      <div className="equipment-heading">
        <div>
          <div className="equipment-eyebrow">ADMINISTRATION</div>
          <h1>Gestion des utilisateurs</h1>
          <p>Gérez les comptes et les accès à la plateforme.</p>
        </div>

        <div className="equipment-heading-actions">
          <button
            className="equipment-secondary-btn"
            onClick={loadUsers}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Actualiser
          </button>

          <button
            className="equipment-primary-btn"
            onClick={openCreateModal}
          >
            <Plus size={17} />
            Nouvel utilisateur
          </button>
        </div>
      </div>

      {/* ALERTS */}
      {error && !modalOpen && !resetModalOpen && (
        <div className="equipment-alert">
          <AlertCircle size={17} />
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="equipment-success">
          <CheckCircle2 size={17} />
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* SUMMARY */}
      <div className="equipment-summary">
        <div className="equipment-summary-card">
          <div className="equipment-summary-icon">
            <UserCog size={21} />
          </div>
          <div>
            <span>Total utilisateurs</span>
            <strong>{users.length}</strong>
          </div>
        </div>

        <div className="equipment-summary-card">
          <div className="equipment-summary-icon">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Utilisateurs actifs</span>
            <strong>{activeUsers}</strong>
          </div>
        </div>

        <div className="equipment-summary-card">
          <div className="equipment-summary-icon">
            <AlertTriangle size={21} />
          </div>
          <div>
            <span>Utilisateurs inactifs</span>
            <strong>{inactiveUsers}</strong>
          </div>
        </div>

        <div className="equipment-summary-card">
          <div className="equipment-summary-icon">
            <KeyRound size={21} />
          </div>
          <div>
            <span>Administrateurs</span>
            <strong>{adminUsers}</strong>
          </div>
        </div>
      </div>

      {/* TOOLBAR */}
      <div className="equipment-toolbar">
        <div className="equipment-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Rechercher par matricule, nom ou rôle..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")}>
              <X size={15} />
            </button>
          )}
        </div>

        <span className="equipment-results-count">
          {filteredUsers.length} utilisateur(s)
        </span>
      </div>

      {/* TABLE */}
      <div className="equipment-table-card">
        <div className="equipment-table-header">
          <div>
            <h3>Liste des utilisateurs</h3>
            <p>Comptes enregistrés dans AssetTrack</p>
          </div>
        </div>

        <div className="equipment-table-wrapper">
          <table className="equipment-table">
            <thead>
              <tr>
                <th>Matricule</th>
                <th>Nom complet</th>
                <th>Rôle</th>
                <th>Statut</th>
                <th>Date de création</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">
                    <div className="equipment-state">
                      <LoaderCircle className="equipment-spinner" size={25} />
                      <span>Chargement des utilisateurs...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan="6">
                    <div className="equipment-state">
                      <UserCog size={30} />
                      <strong>Aucun utilisateur trouvé</strong>
                      <span>
                        {search
                          ? "Essayez avec un autre terme de recherche."
                          : "Aucun utilisateur n'est encore enregistré."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user) => (
                  <tr key={getUserId(user)}>
                    <td>
                      <strong className="user-matricule">
                        {user.matricule}
                      </strong>
                    </td>

                    <td>
                      <div className="user-name-cell">
                        <div className="user-avatar">
                          {user.firstName?.charAt(0)?.toUpperCase()}
                          {user.lastName?.charAt(0)?.toUpperCase()}
                        </div>

                        <span>
                          <strong>
                            {user.firstName} {user.lastName}
                          </strong>
                        </span>
                      </div>
                    </td>

                    <td>
                      <span
                        className={`user-role-badge ${
                          user.role === "admin" ? "admin" : "technician"
                        }`}
                      >
                        {user.role === "admin"
                          ? "Administrateur"
                          : "Technicien"}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`user-status-badge ${
                          user.isActive ? "active" : "inactive"
                        }`}
                      >
                        <span className="user-status-dot"></span>
                        {user.isActive ? "Actif" : "Inactif"}
                      </span>
                    </td>

                    <td>{formatDate(user.createdAt)}</td>

                    <td>
                      <div className="equipment-actions">
                        <button
                          title="Modifier"
                          onClick={() => openEditModal(user)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title="Réinitialiser le mot de passe"
                          onClick={() => openResetModal(user)}
                        >
                          <KeyRound size={16} />
                        </button>

                        <button
                          title={user.isActive ? "Désactiver" : "Activer"}
                          className={
                            user.isActive
                              ? "user-action-deactivate"
                              : "user-action-activate"
                          }
                          onClick={() => openStatusConfirmation(user)}
                        >
                          <Power size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* PAGINATION */}
        {!loading && filteredUsers.length > 0 && (
          <div className="equipment-pagination">
            <span>
              Affichage{" "}
              {(currentPage - 1) * ITEMS_PER_PAGE + 1} à{" "}
              {Math.min(
                currentPage * ITEMS_PER_PAGE,
                filteredUsers.length
              )}{" "}
              sur {filteredUsers.length}
            </span>

            <div>
              <button
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((prev) => prev - 1)}
              >
                <ChevronLeft size={17} />
              </button>

              <span className="pagination-current">
                {currentPage} / {totalPages}
              </span>

              <button
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((prev) => prev + 1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CREATE / EDIT MODAL */}
      {modalOpen && (
        <div className="equipment-modal-overlay">
          <div className="equipment-modal equipment-form-modal">
            <div className="equipment-modal-header">
              <div>
                <h2>
                  {editingUser
                    ? "Modifier l'utilisateur"
                    : "Nouvel utilisateur"}
                </h2>
                <p>
                  {editingUser
                    ? "Modifiez les informations du compte."
                    : "Remplissez les informations du nouveau compte."}
                </p>
              </div>

              <button onClick={closeModal} disabled={saving}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && (
                <div className="equipment-alert">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <div className="equipment-form-grid">
                <div className="equipment-form-group">
                  <label>Matricule *</label>
                  <input
                    type="text"
                    name="matricule"
                    value={form.matricule}
                    onChange={handleFormChange}
                    placeholder="Ex : 06604082"
                    maxLength={8}
                    required
                  />
                  <small>Exactement 8 chiffres.</small>
                </div>

                <div className="equipment-form-group">
                  <label>Rôle *</label>
                  <select
                    name="role"
                    value={form.role}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="technician">Technicien</option>
                    <option value="admin">Administrateur</option>
                  </select>
                </div>

                <div className="equipment-form-group">
                  <label>Prénom *</label>
                  <input
                    type="text"
                    name="firstName"
                    value={form.firstName}
                    onChange={handleFormChange}
                    placeholder="Prénom"
                    required
                  />
                </div>

                <div className="equipment-form-group">
                  <label>Nom *</label>
                  <input
                    type="text"
                    name="lastName"
                    value={form.lastName}
                    onChange={handleFormChange}
                    placeholder="Nom"
                    required
                  />
                </div>

                {!editingUser && (
                  <div className="equipment-form-group full-width">
                    <label>Mot de passe *</label>
                    <div className="user-password-input">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        value={form.password}
                        onChange={handleFormChange}
                        placeholder="Minimum 8 caractères"
                        minLength={8}
                        required
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword
                          ? <EyeOff size={17} />
                          : <Eye size={17} />}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="equipment-modal-footer">
                <button
                  type="button"
                  className="equipment-secondary-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="equipment-primary-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle className="equipment-spinner" size={16} />
                      Enregistrement...
                    </>
                  ) : (
                    editingUser
                      ? "Enregistrer les modifications"
                      : "Créer l'utilisateur"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetModalOpen && resetUser && (
        <div className="equipment-modal-overlay">
          <div className="equipment-modal equipment-form-modal">
            <div className="equipment-modal-header">
              <div>
                <h2>Réinitialiser le mot de passe</h2>
                <p>
                  Nouveau mot de passe pour{" "}
                  <strong>
                    {resetUser.firstName} {resetUser.lastName}
                  </strong>
                </p>
              </div>

              <button onClick={closeResetModal} disabled={saving}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleResetPassword}>
              {error && (
                <div className="equipment-alert">
                  <AlertCircle size={16} />
                  {error}
                </div>
              )}

              <div className="equipment-form-grid">
                <div className="equipment-form-group full-width">
                  <label>Nouveau mot de passe *</label>

                  <div className="user-password-input">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 caractères"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword
                        ? <EyeOff size={17} />
                        : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="equipment-modal-footer">
                <button
                  type="button"
                  className="equipment-secondary-btn"
                  onClick={closeResetModal}
                  disabled={saving}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className="equipment-primary-btn"
                  disabled={saving}
                >
                  {saving ? "Réinitialisation..." : "Réinitialiser"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STATUS CONFIRMATION MODAL */}
      {confirmModalOpen && statusUser && (
        <div className="equipment-modal-overlay">
          <div className="equipment-modal delete-confirm-modal">
            <div className="delete-confirm-content">
              <div className="delete-confirm-icon">
                <AlertTriangle size={27} />
              </div>

              <h2>
                {statusUser.isActive
                  ? "Désactiver cet utilisateur ?"
                  : "Activer cet utilisateur ?"}
              </h2>

              <p>
                Voulez-vous vraiment{" "}
                {statusUser.isActive ? "désactiver" : "activer"} le compte de{" "}
                <strong>
                  {statusUser.firstName} {statusUser.lastName}
                </strong>
                ?
              </p>

              <div className="equipment-modal-footer">
                <button
                  className="equipment-secondary-btn"
                  onClick={closeStatusConfirmation}
                  disabled={statusLoading}
                >
                  Annuler
                </button>

                <button
                  className="delete-confirm-btn"
                  onClick={handleStatusChange}
                  disabled={statusLoading}
                >
                  {statusLoading
                    ? "Traitement..."
                    : statusUser.isActive
                      ? "Désactiver"
                      : "Activer"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
