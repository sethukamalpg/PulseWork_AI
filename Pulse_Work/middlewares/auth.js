const jwt = require("jsonwebtoken");
const { getClient } = require("../db/db");
const { fromRow, USER_PUBLIC_COLUMNS } = require("../models/user");

exports.auth = async (req, res, next) => {
  const authorization = req.headers.authorization || "";
  const bearerToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;
  const token = bearerToken || req.cookies.pulselink_token;

  if (!token) {
    return res.status(401).json({ message: "Unauthorized access" });
  }

  let decoded;
  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "dev-secret-change-me",
    );
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  try {
    const { data, error } = await getClient()
      .from("users")
      .select(USER_PUBLIC_COLUMNS)
      .eq("id", decoded.id)
      .maybeSingle();

    if (error) {
      console.error("Could not load authenticated user:", error.message);
      return res.status(500).json({ message: "Unable to verify user account" });
    }

    const user = fromRow(data);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }
    if (!user.status) {
      return res.status(403).json({ message: "Your account is blocked" });
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error("Authentication database lookup failed:", error.message);
    return res.status(500).json({ message: "Unable to verify user account" });
  }
};

exports.authAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "This route is only for Admin" });
  }
  return next();
};

exports.authUsers = (req, res, next) => {
  if (!req.user || req.user.role !== "user") {
    return res.status(403).json({ message: "This route is only for users" });
  }
  return next();
};
