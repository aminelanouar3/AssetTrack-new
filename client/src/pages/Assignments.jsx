
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  LoaderCircle,
  UserCheck,
  Package,
  CalendarDays,
  ClipboardList
} from "lucide-react";
import api from "../services/api";
import "./Equipment.css";

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("fr-FR") : "—";

export default function Assignments() {
  const [assignments, setAssignments] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0
  });

  const [statistics, setStatistics] = useState({
    total: 0,
    inProgress: 0,
    returned: 0
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showReturnModal, setShowReturnModal] = useState(false);

  const [selectedEquipment, setSelectedEquipment] = useState(null);

  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [equipmentResults, setEquipmentResults] = useState([]);
  const [selectedEquipmentToAssign, setSelectedEquipmentToAssign] =
    useState(null);

  const [employeeSearch, setEmployeeSearch] = useState("");
  const [employeeResults, setEmployeeResults] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  const [assignmentNotes, setAssignmentNotes] = useState("");
  const [returnNotes, setReturnNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const loadStatistics = useCallback(async () => {
  try {
    const response = await api.get(
      "/equipment/assignments/statistics"
    );

    setStatistics(response.data);
  } catch (err) {
    console.error("Erreur statistiques affectations :", err);
  }
}, []);
  
  // Charger l'historique global
  const loadAssignments = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/equipment/assignments", {
        params: {
          page,
          limit: 10
        }
      });

      setAssignments(response.data.assignments || []);

      setPagination(
        response.data.pagination || {
          page: 1,
          totalPages: 1,
          total: 0
        }
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Impossible de charger l'historique des affectations."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
  loadAssignments();
  loadStatistics();
}, [loadAssignments, loadStatistics]);

  // Recherche et filtre locaux sur la page courante
  const filteredAssignments = assignments.filter((assignment) => {
    const query = search.toLowerCase().trim();

    const matchesSearch =
      assignment.equipment?.name?.toLowerCase().includes(query) ||
      assignment.equipment?.serialNumber?.toLowerCase().includes(query) ||
      assignment.employee?.matricule?.includes(query) ||
      assignment.employee?.firstName?.toLowerCase().includes(query) ||
      assignment.employee?.lastName?.toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "all" ||
      assignment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Ouvrir le formulaire d'affectation
  const openAssignModal = () => {
    setEquipmentSearch("");
    setEquipmentResults([]);
    setSelectedEquipmentToAssign(null);

    setEmployeeSearch("");
    setEmployeeResults([]);
    setSelectedEmployee(null);

    setAssignmentNotes("");
    setError("");

    setShowAssignModal(true);
  };

  // Rechercher les équipements disponibles
  const searchAvailableEquipment = async (value) => {
    setEquipmentSearch(value);
    setSelectedEquipmentToAssign(null);

    if (value.trim().length < 2) {
      setEquipmentResults([]);
      return;
    }

    try {
      const response = await api.get("/equipment", {
        params: {
          page: 1,
          limit: 10,
          status: "Available",
          q: value
        }
      });

      setEquipmentResults(response.data.equipment || []);
    } catch {
      setEquipmentResults([]);
    }
  };

  // Rechercher les employés
  const searchEmployees = async (value) => {
    setEmployeeSearch(value);
    setSelectedEmployee(null);

    if (value.trim().length < 2) {
      setEmployeeResults([]);
      return;
    }

    try {
      const response = await api.get("/employees", {
        params: {
          page: 1,
          limit: 10,
          q: value
        }
      });

      setEmployeeResults(
        (response.data.employees || []).filter((employee) =>
          employee.matricule?.includes(value) ||
          `${employee.firstName} ${employee.lastName}`
            .toLowerCase()
            .includes(value.toLowerCase())
        )
      );
    } catch {
      setEmployeeResults([]);
    }
  };

  // Confirmer une affectation
  const handleAssign = async (event) => {
    event.preventDefault();

    if (!selectedEquipmentToAssign || !selectedEmployee) {
      setError("Veuillez sélectionner un équipement et un employé.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await api.patch(
        `/equipment/${selectedEquipmentToAssign._id}/assign`,
        {
          employeeId: selectedEmployee._id,
          notes: assignmentNotes
        }
      );

      setShowAssignModal(false);
      setSuccess("Équipement affecté avec succès.");

      setPage(1);

      if (page === 1) {
        await loadAssignments();
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Erreur lors de l'affectation."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Ouvrir la modal de restitution
  const openReturnModal = (assignment) => {
    setSelectedEquipment(assignment);
    setReturnNotes("");
    setError("");
    setShowReturnModal(true);
  };

  // Confirmer la restitution
  const handleReturn = async (event) => {
    event.preventDefault();

    if (!selectedEquipment) return;

    try {
      setSubmitting(true);
      setError("");

      await api.patch(
        `/equipment/${selectedEquipment.equipment._id}/return`,
        {
          notes: returnNotes
        }
      );

      setShowReturnModal(false);
      setSuccess("Équipement restitué avec succès.");

      await loadAssignments();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Erreur lors de la restitution."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="equipment-page">

      {/* En-tête */}
      <div className="equipment-heading">
        <div>
          <span className="equipment-eyebrow">
            GESTION DU PARC INFORMATIQUE
          </span>

          <h1>Affectations</h1>

          <p>
            Suivez les équipements affectés aux employés et leurs restitutions.
          </p>
        </div>

        <button
          className="equipment-primary-btn"
          onClick={openAssignModal}
        >
          <Plus size={17} />
          Nouvelle affectation
        </button>
      </div>

      {/* Messages */}
      {error && !showAssignModal && !showReturnModal && (
        <div className="equipment-alert">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="equipment-success">
          <UserCheck size={17} />
          {success}

          <button
            className="equipment-icon-btn"
            onClick={() => setSuccess("")}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Statistiques */}
      <div style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "15px",
        marginBottom: "22px"
      }}>
        <div className="equipment-summary">
          <div className="equipment-summary-icon">
            <ClipboardList size={22} />
          </div>

          <div>
            <span>Total des affectations</span>
            <strong>{statistics.total}</strong>
          </div>
        </div>

        <div className="equipment-summary">
          <div className="equipment-summary-icon">
            <UserCheck size={22} />
          </div>

          <div>
            <span>Affectations en cours</span>
            <strong>{statistics.inProgress}</strong>
          </div>
        </div>

        <div className="equipment-summary">
          <div className="equipment-summary-icon">
            <Package size={22} />
          </div>

          <div>
            <span>Équipements restitués</span>
            <strong>{statistics.returned}</strong>
          </div>
        </div>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="equipment-toolbar">
        <div className="equipment-search">
          <Search size={17} />

          <input
            type="text"
            placeholder="Rechercher un équipement ou un employé..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">Tous les statuts</option>
          <option value="In Progress">En cours</option>
          <option value="Returned">Restitués</option>
        </select>

        <button
          className="equipment-icon-btn"
          onClick={loadAssignments}
          title="Actualiser"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Tableau */}
      <div className="equipment-table-card">

        <div className="equipment-table-header">
          <div>
            <h2>Historique des affectations</h2>
            <p>
              Consultez toutes les affectations et les restitutions.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="equipment-state">
            <LoaderCircle
              className="equipment-spinner"
              size={27}
            />
            Chargement des affectations...
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="equipment-state">
            <Package size={30} />

            <strong>Aucune affectation trouvée</strong>

            <span>
              Aucune affectation ne correspond à votre recherche.
            </span>
          </div>
        ) : (
          <div className="equipment-table-wrapper">
            <table className="equipment-table">
              <thead>
                <tr>
                  <th>Équipement</th>
                  <th>Numéro de série</th>
                  <th>Employé</th>
                  <th>Matricule</th>
                  <th>Date d'affectation</th>
                  <th>Date de restitution</th>
                  <th>Statut</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAssignments.map((assignment) => (
                  <tr key={assignment._id}>
                    <td>
                      <div className="equipment-name-cell">
                        <div className="equipment-item-icon">
                          <Package size={18} />
                        </div>

                        <div>
                          <strong>
                            {assignment.equipment?.name || "—"}
                          </strong>

                          <span>
                            {assignment.equipment?.brand || ""}{" "}
                            {assignment.equipment?.model || ""}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
                      {assignment.equipment?.serialNumber || "—"}
                    </td>

                    <td>
                      {assignment.employee
                        ? `${assignment.employee.firstName} ${assignment.employee.lastName}`
                        : "—"}
                    </td>

                    <td>
                      {assignment.employee?.matricule || "—"}
                    </td>

                    <td>
                      {formatDate(assignment.assignedAt)}
                    </td>

                    <td>
                      {formatDate(assignment.returnedAt)}
                    </td>

                    <td>
                      <span
                        className={`equipment-status ${
                          assignment.status === "Returned"
                            ? "status-available"
                            : "status-assigned"
                        }`}
                      >
                        {assignment.status === "Returned"
                          ? "Restitué"
                          : "En cours"}
                      </span>
                    </td>

                    <td>
                      <span className="equipment-muted">
                        {assignment.notes || "—"}
                      </span>
                    </td>

                    <td>
                      <div className="equipment-actions">
                        {assignment.status === "In Progress" && (
                          <button
                            title="Restituer l'équipement"
                            onClick={() => openReturnModal(assignment)}
                          >
                            <CalendarDays size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="equipment-pagination">
          <span>
            Page {pagination.page || page} sur {pagination.totalPages || 1}
            {" · "}
            {pagination.total || 0} affectation(s)
          </span>

          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              <ChevronLeft size={16} />
            </button>

            <button
              disabled={
                page >= (pagination.totalPages || 1) || loading
              }
              onClick={() => setPage((current) => current + 1)}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Modal nouvelle affectation */}
      {showAssignModal && (
        <div className="equipment-modal-overlay">
          <form
            className="equipment-modal equipment-action-modal"
            onSubmit={handleAssign}
          >
            <div className="equipment-modal-header">
              <div>
                <h2>Nouvelle affectation</h2>
                <p>Attribuer un équipement à un employé</p>
              </div>

              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="equipment-alert">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            {/* Recherche équipement */}
            <div className="maintenance-search-field">
              <label>Équipement disponible</label>

              <input
                value={equipmentSearch}
                onChange={(event) =>
                  searchAvailableEquipment(event.target.value)
                }
                placeholder="Rechercher par nom ou numéro de série..."
              />

              {equipmentResults.length > 0 && (
                <div className="maintenance-search-results">
                  {equipmentResults.map((equipment) => (
                    <button
                      type="button"
                      key={equipment._id}
                      onClick={() => {
                        setSelectedEquipmentToAssign(equipment);
                        setEquipmentSearch(
                          `${equipment.name} — ${equipment.serialNumber}`
                        );
                        setEquipmentResults([]);
                      }}
                    >
                      <strong>{equipment.name}</strong>
                      <span>
                        Série : {equipment.serialNumber}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedEquipmentToAssign && (
                <p className="equipment-muted">
                  Équipement sélectionné :{" "}
                  {selectedEquipmentToAssign.name}
                </p>
              )}
            </div>

            {/* Recherche employé */}
            <div
              className="maintenance-search-field"
              style={{ marginTop: 20 }}
            >
              <label>Employé</label>

              <input
                value={employeeSearch}
                onChange={(event) =>
                  searchEmployees(event.target.value)
                }
                placeholder="Rechercher par matricule ou nom..."
              />

              {employeeResults.length > 0 && (
                <div className="maintenance-search-results">
                  {employeeResults.map((employee) => (
                    <button
                      type="button"
                      key={employee._id}
                      onClick={() => {
                        setSelectedEmployee(employee);
                        setEmployeeSearch(
                          `${employee.firstName} ${employee.lastName} — ${employee.matricule}`
                        );
                        setEmployeeResults([]);
                      }}
                    >
                      <strong>
                        {employee.firstName} {employee.lastName}
                      </strong>

                      <span>
                        Matricule : {employee.matricule}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {selectedEmployee && (
                <p className="equipment-muted">
                  Employé sélectionné : {selectedEmployee.matricule}
                </p>
              )}
            </div>

            {/* Notes */}
            <label className="equipment-action-field">
              Notes
              <textarea
                value={assignmentNotes}
                onChange={(event) =>
                  setAssignmentNotes(event.target.value)
                }
                placeholder="Notes concernant cette affectation..."
              />
            </label>

            <div className="equipment-modal-footer">
              <button
                type="button"
                className="equipment-secondary-btn"
                onClick={() => setShowAssignModal(false)}
              >
                Annuler
              </button>

              <button
                type="submit"
                className="equipment-primary-btn"
                disabled={
                  submitting ||
                  !selectedEquipmentToAssign ||
                  !selectedEmployee
                }
              >
                {submitting
                  ? "Enregistrement..."
                  : "Confirmer l'affectation"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal restitution */}
      {showReturnModal && (
        <div className="equipment-modal-overlay">
          <form
            className="equipment-modal equipment-action-modal"
            onSubmit={handleReturn}
          >
            <div className="equipment-modal-header">
              <div>
                <h2>Restitution de l'équipement</h2>
                <p>Confirmer le retour de cet équipement</p>
              </div>

              <button
                type="button"
                onClick={() => setShowReturnModal(false)}
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="equipment-alert">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <p>
              Confirmer la restitution de{" "}
              <strong>
                {selectedEquipment?.equipment?.name}
              </strong>{" "}
              ?
            </p>

            <label className="equipment-action-field">
              Notes de restitution

              <textarea
                value={returnNotes}
                onChange={(event) =>
                  setReturnNotes(event.target.value)
                }
                placeholder="État de l'équipement, remarques..."
              />
            </label>

            <div className="equipment-modal-footer">
              <button
                type="button"
                className="equipment-secondary-btn"
                onClick={() => setShowReturnModal(false)}
              >
                Annuler
              </button>

              <button
                type="submit"
                className="equipment-primary-btn"
                disabled={submitting}
              >
                {submitting
                  ? "Enregistrement..."
                  : "Confirmer la restitution"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
