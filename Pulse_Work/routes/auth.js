const express = require("express");
const {
  createUser,
  login,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");
const router = express.Router();
router.post("/createUser", createUser);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;
