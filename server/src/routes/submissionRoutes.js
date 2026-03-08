const express = require("express");
const rateLimit = require("express-rate-limit");
const authRequired = require("../middleware/auth");
const validate = require("../middleware/validate");
const { submitSchema } = require("../utils/validators");
const { submit, mySubmissions, getSubmission } = require("../controllers/submissionController");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/:problemId", authRequired, limiter, validate(submitSchema), submit);
router.get("/me", authRequired, mySubmissions);
router.get("/:id", authRequired, getSubmission);

module.exports = router;
