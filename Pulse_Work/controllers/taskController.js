const { getClient } = require("../db/db");
const { fromRow, TASK_COLUMNS } = require("../models/tasks");

exports.createTask = async (req, res) => {
  try {
    const { taskName, taskDescription, priority, assignTo } = req.body;
    if (!taskName || !taskDescription || !priority || !assignTo) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }

    const { data: user, error: userError } = await getClient()
      .from("users")
      .select("id,status")
      .eq("id", assignTo)
      .maybeSingle();

    if (userError) {
      throw userError;
    }
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (!user.status) {
      return res.status(400).json({ success: false, message: "User is inactive" });
    }

    const { data, error } = await getClient()
      .from("tasks")
      .insert({
        title: taskName,
        description: taskDescription,
        priority,
        assigned_to: assignTo,
        assigned_by: req.user._id,
      })
      .select(TASK_COLUMNS)
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: fromRow(data),
    });
  } catch (error) {
    console.error("Could not create task:", error.message);
    return res.status(500).json({ success: false, message: "Could not create task" });
  }
};

exports.getTask = async (req, res) => {
  try {
    let query = getClient().from("tasks").select(TASK_COLUMNS);
    query =
      req.user.role === "admin"
        ? query.eq("assigned_by", req.user._id)
        : query.eq("assigned_to", req.user._id);

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(fromRow),
      message: "Tasks fetched successfully",
    });
  } catch (error) {
    console.error("Could not fetch tasks:", error.message);
    return res.status(500).json({ success: false, message: "Could not fetch tasks" });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({ success: false, message: "Task id is required" });
    }

    const { data, error } = await getClient()
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("assigned_by", req.user._id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error("Could not delete task:", error.message);
    return res.status(500).json({ success: false, message: "Could not delete task" });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { id, status } = req.body;
    const allowedStatuses = ["pending", "in-progress", "completed"];
    if (!id || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Provide a task id and valid status",
      });
    }

    const { data, error } = await getClient()
      .from("tasks")
      .update({ status })
      .eq("id", id)
      .eq("assigned_to", req.user._id)
      .select(TASK_COLUMNS)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({ success: false, message: "Task not found" });
    }

    return res.status(200).json({
      success: true,
      data: fromRow(data),
      message: "Task status updated",
    });
  } catch (error) {
    console.error("Could not update task status:", error.message);
    return res.status(500).json({ success: false, message: "Could not update task status" });
  }
};

async function countTasks({ userId, status } = {}) {
  let query = getClient().from("tasks").select("id", { count: "exact", head: true });

  if (userId) {
    query = query.eq("assigned_to", userId);
  }
  if (status) {
    query = query.eq("status", status);
  }

  const { count, error } = await query;
  if (error) {
    throw error;
  }
  return count || 0;
}

exports.getTaskStats = async (req, res) => {
  try {
    const userId = req.user.role === "admin" ? undefined : req.user._id;
    const [
      totalTasks,
      totalPendingTasks,
      totalInProgressTasks,
      totalCompletedTasks,
    ] = await Promise.all([
      countTasks({ userId }),
      countTasks({ userId, status: "pending" }),
      countTasks({ userId, status: "in-progress" }),
      countTasks({ userId, status: "completed" }),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalTasks,
        totalPendingTasks,
        totalInProgressTasks,
        totalCompletedTasks,
      },
      message: "Task stats fetched successfully",
    });
  } catch (error) {
    console.error("Could not fetch task statistics:", error.message);
    return res.status(500).json({
      success: false,
      message: "Could not fetch task statistics",
    });
  }
};

exports.getRecentTasks = async (req, res) => {
  try {
    let query = getClient()
      .from("tasks")
      .select(TASK_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(5);

    query =
      req.user.role === "admin"
        ? query.eq("assigned_by", req.user._id)
        : query.eq("assigned_to", req.user._id);

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(fromRow),
      message: "Recent tasks fetched successfully",
    });
  } catch (error) {
    console.error("Could not fetch recent tasks:", error.message);
    return res.status(500).json({ success: false, message: "Could not fetch recent tasks" });
  }
};

exports.getTaskByStatus = async (req, res) => {
  try {
    const { status } = req.query;
    const allowedStatuses = ["pending", "in-progress", "completed"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid status: pending, in-progress, or completed",
      });
    }

    let query = getClient()
      .from("tasks")
      .select(TASK_COLUMNS)
      .eq("status", status);

    query =
      req.user.role === "admin"
        ? query.eq("assigned_by", req.user._id)
        : query.eq("assigned_to", req.user._id);

    const { data, error } = await query;
    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map(fromRow),
      message: "Tasks fetched successfully",
    });
  } catch (error) {
    console.error("Could not fetch tasks by status:", error.message);
    return res.status(500).json({ success: false, message: "Could not fetch tasks" });
  }
};
