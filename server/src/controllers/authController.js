const bcrypt = require("bcryptjs");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { signAccessToken, signRefreshToken, verifyRefreshToken } = require("../services/tokenService");
const env = require("../config/env");
const AppError = require("../utils/AppError");

function refreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const exists = await User.findOne({ email });
  if (exists) throw new AppError("Email already exists", 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, role: "USER" });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie("refreshToken", refreshToken, refreshCookieOptions());

  res.status(201).json({
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) throw new AppError("Invalid credentials", 401);

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError("Invalid credentials", 401);

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie("refreshToken", refreshToken, refreshCookieOptions());

  res.json({
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) throw new AppError("Refresh token missing", 401);

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch (error) {
    throw new AppError("Invalid refresh token", 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new AppError("User not found", 401);

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie("refreshToken", refreshToken, refreshCookieOptions());

  res.json({
    accessToken,
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

const logout = asyncHandler(async (_req, res) => {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSecure ? "none" : "lax",
  });
  res.json({ message: "Logged out" });
});

const me = asyncHandler(async (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

module.exports = { register, login, refresh, logout, me };
