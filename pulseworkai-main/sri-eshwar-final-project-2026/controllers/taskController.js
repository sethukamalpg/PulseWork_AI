const User = require("../models/user");
const Task = require("../models/tasks");

exports.createTask = async (req, res) => {
  try {
    const taskName = req.body.taskName || req.body.title;
    const taskDescription = req.body.taskDescription || req.body.description;
    const priority = req.body.priority;
    const assignTo = req.body.assignTo || req.body.assignedTo;

    if (!taskName || !taskDescription || !priority || !assignTo) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
      });
    }

    const checkUser = await User.findById(assignTo);
    if (!checkUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    if (checkUser.status === false) {
      return res.status(400).json({
        success: false,
        message: "User is inactive",
      });
    }

    const createdTask = await Task.createTask({
      title: taskName,
      description: taskDescription,
      priority,
      assignedTo: assignTo,
      assignedBy: req.user.id,
    });

    return res.status(200).json({
      success: true,
      message: "Task created successfully",
      data: createdTask,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getTask = async (req, res) => {
  try {
    const tasks = await Task.findTasks({ user: req.user });
    return res.status(200).json({
      success: true,
      data: tasks,
      totalTasks: tasks.length,
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getRecentTasks = async (req, res) => {
  try {
    const recentTasks = await Task.findTasks({ user: req.user, limit: 5 });
    return res.status(200).json({
      success: true,
      data: recentTasks,
      totalTasks: recentTasks.length,
      message: "Recent tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getTaskByStatus = async (req, res) => {
  try {
    const requestedStatus =
      typeof req.query.status === "string"
        ? req.query.status.trim().toLowerCase()
        : "";
    const status =
      requestedStatus === "inprogress" ? "in-progress" : requestedStatus;
    const validStatuses = ["pending", "in-progress", "completed"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide a valid status: pending, in-progress, or completed",
      });
    }

    const tasks = await Task.findTasks({ user: req.user, status });

    return res.status(200).json({
      success: true,
      data: tasks,
      totalTasks: tasks.length,
      message: "Tasks fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateTaskStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "in-progress", "completed"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid task status",
      });
    }

    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }
    if (String(task.assignedTo) !== String(req.user.id)) {
      return res.status(403).json({
        success: false,
        message: "You can only update tasks assigned to you",
      });
    }

    const updatedTask = await Task.updateStatus(req.params.id, status);
    return res.status(200).json({
      success: true,
      data: updatedTask,
      message: "Task status updated successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.body;
    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Please provide task id",
      });
    }

    const deletedTask = await Task.deleteByIdAndAssigner(id, req.user.id);
    if (!deletedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

exports.getAllTaskStats = async (req, res) => {
  try {
    const stats = await Task.getStats(req.user);
    return res.status(200).json({
      success: true,
      data: stats,
      message: "Task stats fetched successfully",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};
