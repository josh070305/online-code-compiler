const express = require("express");
const { register, login, refresh, logout, me } = require("../controllers/authController");
const validate = require("../middleware/validate");
const authRequired = require("../middleware/auth");
const { registerSchema, loginSchema } = require("../utils/validators");

const router = express.Router();

router.post("/register", validate(registerSchema), register);
router.post("/login", validate(loginSchema), login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", authRequired, me);

module.exports = router;
