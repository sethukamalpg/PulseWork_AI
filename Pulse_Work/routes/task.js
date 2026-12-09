const express = require("express");
const {
  createTask,
  getTask,
  deleteTask,
  getTaskStats,
  getRecentTasks,
  getTaskByStatus,
  updateTaskStatus,
} = require("../controllers/taskController");
const { auth, authAdmin } = require("../middlewares/auth");
const router = express.Router();

router.post("/createTask", auth, authAdmin, createTask);
router.get("/getAllTasks", auth, getTask);
router.patch("/updateTaskStatus", auth, updateTaskStatus);
router.delete("/deleteTask", auth, authAdmin, deleteTask);
router.get("/getTaskStats", auth, getTaskStats);
router.get("/getRecentTasks", auth, getRecentTasks);
router.get("/getTaskByStatus", auth, getTaskByStatus);
module.exports = router;
