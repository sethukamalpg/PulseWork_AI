const { getSupabase } = require("../db/db");

const TASK_SELECT =
  "id, title, description, priority, status, assigned_to, assigned_by, created_at, assignee:users!tasks_assigned_to_fkey(id, name, email)";

function mapTask(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    assignedTo: row.assignee
      ? {
          _id: row.assignee.id,
          id: row.assignee.id,
          name: row.assignee.name,
          email: row.assignee.email,
        }
      : row.assigned_to,
    assignedBy: row.assigned_by,
    createdAt: row.created_at,
  };
}

function getFilterColumn(user) {
  return user.role === "admin"
    ? { column: "assigned_by", value: user.id || user._id }
    : { column: "assigned_to", value: user.id || user._id };
}

exports.createTask = async ({
  title,
  description,
  priority,
  assignedTo,
  assignedBy,
}) => {
  const { data, error } = await getSupabase()
    .from("tasks")
    .insert({
      title,
      description,
      priority,
      assigned_to: assignedTo,
      assigned_by: assignedBy,
    })
    .select(TASK_SELECT)
    .single();
  if (error) throw error;
  return mapTask(data);
};

exports.findTasks = async ({ user, status, limit } = {}) => {
  const { column, value } = getFilterColumn(user);
  let query = getSupabase()
    .from("tasks")
    .select(TASK_SELECT)
    .eq(column, value)
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }
  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(mapTask);
};

exports.findById = async (id) => {
  const { data, error } = await getSupabase()
    .from("tasks")
    .select("id, title, description, priority, status, assigned_to, assigned_by, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data
    ? {
        _id: data.id,
        id: data.id,
        title: data.title,
        description: data.description,
        priority: data.priority,
        status: data.status,
        assignedTo: data.assigned_to,
        assignedBy: data.assigned_by,
        createdAt: data.created_at,
      }
    : null;
};

exports.updateStatus = async (id, status) => {
  const { data, error } = await getSupabase()
    .from("tasks")
    .update({ status })
    .eq("id", id)
    .select(TASK_SELECT)
    .single();
  if (error) throw error;
  return mapTask(data);
};

exports.deleteByIdAndAssigner = async (id, assignedBy) => {
  const { data, error } = await getSupabase()
    .from("tasks")
    .delete()
    .eq("id", id)
    .eq("assigned_by", assignedBy)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return data ? { _id: data.id, id: data.id } : null;
};

exports.getStats = async (user) => {
  const { column, value } = getFilterColumn(user);
  const { data, error } = await getSupabase()
    .from("tasks")
    .select("status")
    .eq(column, value);
  if (error) throw error;

  const rows = data || [];
  let totalPendingTasks = 0;
  let totalInProgressTasks = 0;
  let totalCompletedTasks = 0;

  for (const row of rows) {
    if (row.status === "pending") totalPendingTasks += 1;
    else if (row.status === "in-progress") totalInProgressTasks += 1;
    else if (row.status === "completed") totalCompletedTasks += 1;
  }

  return {
    totalTasks: rows.length,
    totalPendingTasks,
    totalInProgressTasks,
    totalCompletedTasks,
  };
};
