
const mongoose = require("mongoose");
const Equipment = require("../models/Equipment");
const Category = require("../models/Category");
const Employee = require("../models/Employee");

class EquipmentServiceError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

const validId = (id) => mongoose.isValidObjectId(id);

const validateCategory = async (categoryId) => {
  if (!validId(categoryId)) {
    throw new EquipmentServiceError("Invalid category ID", 400);
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    throw new EquipmentServiceError("Category not found", 404);
  }
};

const createEquipment = async (data) => {
  await validateCategory(data.categoryId);

  return Equipment.create(data);
};

const getEquipment = async (filters = {}) => {
  const page = Math.max(1, Number.parseInt(filters.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(filters.limit, 10) || 10));

  const query = {};

  if (filters.status) {
    const allowedStatuses = ["Available", "Assigned", "Maintenance", "Retired"];

    if (!allowedStatuses.includes(filters.status)) {
      throw new EquipmentServiceError("Invalid equipment status", 400);
    }

    query.status = filters.status;
  }

  if (filters.categoryId) {
    if (!validId(filters.categoryId)) {
      throw new EquipmentServiceError("Invalid category ID", 400);
    }

    query.categoryId = filters.categoryId;
  }

  if (filters.q && filters.q.trim()) {
    query.$text = { $search: filters.q.trim() };
  }

  const sort = query.$text
    ? { score: { $meta: "textScore" } }
    : { createdAt: -1 };

  const [equipment, total] = await Promise.all([
    Equipment.find(query)
      .populate("categoryId", "name description")
      .populate("currentEmployeeId", "matricule firstName lastName department")
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Equipment.countDocuments(query)
  ]);

  return {
    equipment,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }
  };
};

const getEquipmentById = async (id) => {
  if (!validId(id)) {
    throw new EquipmentServiceError("Invalid equipment ID", 400);
  }

  const equipment = await Equipment.findById(id)
    .populate("categoryId", "name description")
    .populate("currentEmployeeId", "matricule firstName lastName department")
    .populate("assignmentHistory.employeeId", "matricule firstName lastName");

  if (!equipment) {
    throw new EquipmentServiceError("Equipment not found", 404);
  }

  return equipment;
};

const updateEquipment = async (id, data) => {
  const equipment = await getEquipmentById(id);

  const allowedFields = [
    "name",
    "serialNumber",
    "brand",
    "model",
    "categoryId",
    "specifications",
    "status",
    "purchasePrice",
    "purchaseDate",
    "warrantyEndDate",
    "tags"
  ];

  if (data.categoryId !== undefined) {
    await validateCategory(data.categoryId);
  }

  if (data.status !== undefined) {
    const allowedStatuses = ["Available", "Maintenance", "Retired"];

    if (!allowedStatuses.includes(data.status)) {
      throw new EquipmentServiceError(
        "Use the assignment and return endpoints to manage the Assigned status",
        400
      );
    }

    if (equipment.status === "Assigned") {
      throw new EquipmentServiceError(
        "Return the equipment before changing its status",
        400
      );
    }
  }

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      equipment[field] = data[field];
    }
  }

  await equipment.save();
  return equipment;
};

const deleteEquipment = async (id) => {
  const equipment = await getEquipmentById(id);

  if (equipment.status === "Assigned") {
    throw new EquipmentServiceError(
      "Return the equipment before deleting it",
      400
    );
  }

  await equipment.deleteOne();
};

const assignEquipment = async (id, employeeId, notes = "") => {
  if (!validId(id)) {
    throw new EquipmentServiceError("Invalid equipment ID", 400);
  }

  if (!validId(employeeId)) {
    throw new EquipmentServiceError("Invalid employee ID", 400);
  }

  const [equipment, employee] = await Promise.all([
    Equipment.findById(id),
    Employee.findById(employeeId)
  ]);

  if (!equipment) {
    throw new EquipmentServiceError("Equipment not found", 404);
  }

  if (!employee) {
    throw new EquipmentServiceError("Employee not found", 404);
  }

  if (equipment.status !== "Available") {
    throw new EquipmentServiceError(
      "Only available equipment can be assigned",
      400
    );
  }

  equipment.status = "Assigned";
  equipment.currentEmployeeId = employee._id;

  equipment.assignmentHistory.push({
    employeeId: employee._id,
    assignedAt: new Date(),
    notes: typeof notes === "string" ? notes.trim() : ""
  });

  await equipment.save();
  return equipment;
};

const returnEquipment = async (id, notes = "") => {
  if (!validId(id)) {
    throw new EquipmentServiceError("Invalid equipment ID", 400);
  }

  const equipment = await Equipment.findById(id);

  if (!equipment) {
    throw new EquipmentServiceError("Equipment not found", 404);
  }

  if (equipment.status !== "Assigned") {
    throw new EquipmentServiceError("Equipment is not currently assigned", 400);
  }

  const activeAssignment = [...equipment.assignmentHistory]
    .reverse()
    .find((assignment) => !assignment.returnedAt);

  if (!activeAssignment) {
    throw new EquipmentServiceError(
      "No active assignment was found in the history",
      400
    );
  }

  activeAssignment.returnedAt = new Date();

  if (typeof notes === "string" && notes.trim()) {
    activeAssignment.notes = activeAssignment.notes
      ? `${activeAssignment.notes} | Return: ${notes.trim()}`
      : `Return: ${notes.trim()}`;
  }

  equipment.status = "Available";
  equipment.currentEmployeeId = null;

  await equipment.save();
  return equipment;
};


const getEquipmentStatistics = async () => {
  const statistiques = await Equipment.aggregate([
    {
      $facet: {
        // Nombre d'équipements par catégorie
        parCategorie: [
          {
            $group: {
              _id: "$categoryId",
              nombre: { $sum: 1 }
            }
          },
          {
            $lookup: {
              from: "categories",
              localField: "_id",
              foreignField: "_id",
              as: "categorie"
            }
          },
          {
            $unwind: {
              path: "$categorie",
              preserveNullAndEmptyArrays: true
            }
          },
          {
            $project: {
              _id: 0,
              categorie: {
                $ifNull: ["$categorie.name", "Sans catégorie"]
              },
              nombre: 1
            }
          },
          { $sort: { nombre: -1 } }
        ],

        // Nombre d'équipements par statut
        parStatut: [
          {
            $group: {
              _id: "$status",
              nombre: { $sum: 1 }
            }
          },
          {
            $project: {
              _id: 0,
              statut: "$_id",
              nombre: 1
            }
          },
          { $sort: { nombre: -1 } }
        ],

        // Valeur financière du parc informatique
        resumeFinancier: [
          {
            $group: {
              _id: null,
              nombreTotal: { $sum: 1 },
              valeurTotale: { $sum: "$purchasePrice" },
              prixMoyen: { $avg: "$purchasePrice" }
            }
          },
          {
            $project: {
              _id: 0,
              nombreTotal: 1,
              valeurTotale: { $round: ["$valeurTotale", 2] },
              prixMoyen: { $round: ["$prixMoyen", 2] }
            }
          }
        ]
      }
    }
  ]);

  return statistiques[0] || {
    parCategorie: [],
    parStatut: [],
    resumeFinancier: []
  };
};


const getEquipmentAssignments = async (page = 1, limit = 10) => {
  page = Math.max(1, Number(page) || 1);
  limit = Math.min(100, Math.max(1, Number(limit) || 10));

  const pipeline = [
    {
      $match: {
        "assignmentHistory.0": { $exists: true }
      }
    },
    { $unwind: "$assignmentHistory" },
    {
      $lookup: {
        from: "employees",
        localField: "assignmentHistory.employeeId",
        foreignField: "_id",
        as: "employee"
      }
    },
    {
      $unwind: {
        path: "$employee",
        preserveNullAndEmptyArrays: true
      }
    },
    { $sort: { "assignmentHistory.assignedAt": -1 } },
    {
      $facet: {
        assignments: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          {
            $project: {
              _id: "$assignmentHistory._id",
              equipment: {
                _id: "$_id",
                name: "$name",
                serialNumber: "$serialNumber",
                brand: "$brand",
                model: "$model"
              },
              employee: {
                _id: "$employee._id",
                matricule: "$employee.matricule",
                firstName: "$employee.firstName",
                lastName: "$employee.lastName"
              },
              assignedAt: "$assignmentHistory.assignedAt",
              returnedAt: "$assignmentHistory.returnedAt",
              notes: "$assignmentHistory.notes",
              status: {
                $cond: [
                  { $ifNull: ["$assignmentHistory.returnedAt", false] },
                  "Returned",
                  "In Progress"
                ]
              }
            }
          }
        ],
        metadata: [
          { $count: "total" }
        ]
      }
    }
  ];

  const result = await Equipment.aggregate(pipeline);

  const assignments = result[0]?.assignments || [];
  const total = result[0]?.metadata[0]?.total || 0;

  return {
    assignments,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  };
};


const getEquipmentAssignmentStatistics = async () => {
  const result = await Equipment.aggregate([
    {
      $unwind: "$assignmentHistory"
    },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        inProgress: {
          $sum: {
            $cond: [
              { $eq: [{ $ifNull: ["$assignmentHistory.returnedAt", null] }, null] },
              1,
              0
            ]
          }
        },
        returned: {
          $sum: {
            $cond: [
              { $ne: [{ $ifNull: ["$assignmentHistory.returnedAt", null] }, null] },
              1,
              0
            ]
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        total: 1,
        inProgress: 1,
        returned: 1
      }
    }
  ]);

  return result[0] || {
    total: 0,
    inProgress: 0,
    returned: 0
  };
};


module.exports = {
  EquipmentServiceError,
  createEquipment,
  getEquipment,
  getEquipmentById,
  updateEquipment,
  deleteEquipment,
  assignEquipment,
  returnEquipment,
  getEquipmentStatistics,
  getEquipmentAssignments,
  getEquipmentAssignmentStatistics
};
