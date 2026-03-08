const express = require("express");
const rateLimit = require("express-rate-limit");
const authRequired = require("../middleware/auth");
const validate = require("../middleware/validate");
const { runSchema } = require("../utils/validators");
const { createRun, getRun } = require("../controllers/runController");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/", authRequired, limiter, validate(runSchema), createRun);
router.get("/:runId", authRequired, getRun);

module.exports = router;
