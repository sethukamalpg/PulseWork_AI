exports.TASK_COLUMNS =
  "id,title,description,priority,status,assigned_to,assigned_by,created_at,assignedTo:users!tasks_assigned_to_fkey(id,name,email)";

exports.fromRow = (row) => {
  if (!row) {
    return null;
  }

  const assignedTo = row.assignedTo
    ? {
        _id: row.assignedTo.id,
        name: row.assignedTo.name,
        email: row.assignedTo.email,
      }
    : row.assigned_to;

  return {
    _id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    assignedTo,
    assignedBy: row.assigned_by,
    createdAt: row.created_at,
  };
};
