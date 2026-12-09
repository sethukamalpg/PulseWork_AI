const express = require("express");
const {
  loginFunction,
  logoutFunction,
  getCurrentUser,
  updateCurrentUser,
} = require("../controllers/authController");
const { auth } = require("../middlewares/auth");

const router = express.Router();
router.post("/login", loginFunction);
router.post("/logout", logoutFunction);
router.get("/me", auth, getCurrentUser);
router.patch("/me", auth, updateCurrentUser);
module.exports = router;
