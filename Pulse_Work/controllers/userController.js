const bcrypt = require("bcryptjs");
const { getClient } = require("../db/db");
const { fromRow, USER_PUBLIC_COLUMNS } = require("../models/user");

function publicUser(user) {
  const { password, resetPasswordToken, resetPasswordExpires, status, ...safeUser } = user;
  return { ...safeUser, blocked: !status };
}

exports.getAllUsers = async (req, res) => {
  try {
    const { data, error } = await getClient()
      .from("users")
      .select(USER_PUBLIC_COLUMNS)
      .eq("role", "user");

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data.map((row) => publicUser(fromRow(row))),
      message: "Users fetched successfully",
    });
  } catch (error) {
    console.error("Could not fetch users:", error.message);
    return res.status(500).json({ success: false, message: "Could not fetch users" });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { email, name, password } = req.body;
    if (!email || !name || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
      });
    }

    const { data, error } = await getClient()
      .from("users")
      .insert({
        email: email.trim().toLowerCase(),
        name: name.trim(),
        password_hash: await bcrypt.hash(password, 10),
        role: "user",
      })
      .select(USER_PUBLIC_COLUMNS)
      .single();

    if (error?.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }
    if (error) {
      throw error;
    }

    return res.status(201).json({
      success: true,
      data: publicUser(fromRow(data)),
      message: "User created successfully",
    });
  } catch (error) {
    console.error("Could not create user:", error.message);
    return res.status(500).json({ success: false, message: "Could not create user" });
  }
};

exports.blockUsers = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: "User id is required" });
    }

    const { data: currentRow, error: findError } = await getClient()
      .from("users")
      .select(USER_PUBLIC_COLUMNS)
      .eq("id", userId)
      .eq("role", "user")
      .maybeSingle();

    if (findError) {
      throw findError;
    }
    if (!currentRow) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const { data, error } = await getClient()
      .from("users")
      .update({ status: !currentRow.status })
      .eq("id", userId)
      .select(USER_PUBLIC_COLUMNS)
      .single();

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: publicUser(fromRow(data)),
      message: "User status updated",
    });
  } catch (error) {
    console.error("Could not update user status:", error.message);
    return res.status(500).json({ success: false, message: "Could not update user status" });
  }
};

exports.deleteUsers = async (req, res) => {
  try {
    const { data, error } = await getClient()
      .from("users")
      .delete()
      .eq("id", req.params.id)
      .eq("role", "user")
      .select("id")
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({ success: true, message: "User deleted" });
  } catch (error) {
    console.error("Could not delete user:", error.message);
    return res.status(500).json({ success: false, message: "Could not delete user" });
  }
};

exports.getMe = (req, res) => {
  return res.status(200).json({
    success: true,
    data: publicUser(req.user),
  });
};

exports.updateMe = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ success: false, message: "Name is required" });
    }

    const { data, error } = await getClient()
      .from("users")
      .update({ name })
      .eq("id", req.user._id)
      .select(USER_PUBLIC_COLUMNS)
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      data: publicUser(fromRow(data)),
      message: "Profile updated",
    });
  } catch (error) {
    console.error("Could not update profile:", error.message);
    return res.status(500).json({ success: false, message: "Could not update profile" });
  }
};
