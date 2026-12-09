const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const { getClient } = require("../db/db");
const { fromRow } = require("../models/user");

const resetResponse = {
  success: true,
  message: "If an account exists for that email, a password reset link has been sent.",
};

exports.createUser = async (req, res) => {
  try {
    const { email, name, password } = req.body;
    if (!email || !name || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide all the required fields",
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
      .select("id,email,name,role")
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

    const user = fromRow(data);
    return res.status(201).json({
      success: true,
      message: "User created successfully",
      data: { id: user._id, email: user.email, name: user.name, role: user.role },
    });
  } catch (error) {
    console.error("User registration failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create user",
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const { data, error } = await getClient()
      .from("users")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .maybeSingle();

    if (error) {
      throw error;
    }

    const user = fromRow(data);
    if (
      !user ||
      !user.status ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET || "dev-secret-change-me",
      { expiresIn: "1d" },
    );
    return res.json({
      success: true,
      token,
      data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to log in",
    });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const requiredSmtpSettings = [
      "SMTP_HOST",
      "SMTP_PORT",
      "SMTP_USER",
      "SMTP_PASS",
      "SMTP_FROM",
    ];
    if (requiredSmtpSettings.some((setting) => !process.env[setting])) {
      console.error("Password reset email is not configured");
      return res.status(503).json({
        success: false,
        message: "Password reset is temporarily unavailable. Please try again later.",
      });
    }

    const { data, error } = await getClient()
      .from("users")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .eq("status", true)
      .maybeSingle();

    if (error) {
      throw error;
    }

    const user = fromRow(data);
    if (!user) {
      return res.json(resetResponse);
    }

    const token = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const { error: updateError } = await getClient()
      .from("users")
      .update({
        reset_password_token: hashedToken,
        reset_password_expires: expiresAt,
      })
      .eq("id", user._id);

    if (updateError) {
      throw updateError;
    }

    const resetUrl = new URL(
      "/reset-password",
      process.env.FRONTEND_URL || "http://localhost:5173",
    );
    resetUrl.searchParams.set("token", token);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: user.email,
        subject: "Reset your PulseWorks password",
        text: `Use this link to reset your PulseWorks password within 15 minutes:\n\n${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
      });
    } catch (mailError) {
      console.error("Password reset email delivery failed:", mailError);
      const { error: clearError } = await getClient()
        .from("users")
        .update({
          reset_password_token: null,
          reset_password_expires: null,
        })
        .eq("id", user._id);

      if (clearError) {
        console.error("Could not clear the failed password reset token:", clearError.message);
      }

      return res.status(503).json({
        success: false,
        message: "Unable to send a password reset email right now. Please try again later.",
      });
    }

    return res.json(resetResponse);
  } catch (error) {
    console.error("Password reset request failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to process the password reset request.",
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (typeof token !== "string" || !token || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required",
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");
    const { data, error } = await getClient()
      .from("users")
      .update({
        password_hash: await bcrypt.hash(password, 10),
        reset_password_token: null,
        reset_password_expires: null,
      })
      .eq("reset_password_token", hashedToken)
      .gt("reset_password_expires", new Date().toISOString())
      .eq("status", true)
      .select("id")
      .maybeSingle();

    if (error) {
      throw error;
    }
    if (!data) {
      return res.status(400).json({
        success: false,
        message: "This password reset link is invalid or has expired.",
      });
    }

    return res.json({
      success: true,
      message: "Password reset successfully. You can now log in.",
    });
  } catch (error) {
    console.error("Password reset failed:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to reset your password.",
    });
  }
};
