const express = require("express");
const {
  getAllUsers,
  createUser,
  blockUsers,
  deleteUsers,
  getMe,
  updateMe,
} = require("../controllers/userController");
const { auth, authAdmin } = require("../middlewares/auth");

const router = express.Router();

router.get("/me", auth, getMe);
router.put("/me", auth, updateMe);
router.get("/getAllUsers", auth, authAdmin, getAllUsers);
router.post("/createUser", auth, authAdmin, createUser);
router.patch("/blockUsers", auth, authAdmin, blockUsers);
router.delete("/deleteUsers/:id", auth, authAdmin, deleteUsers);

module.exports = router;