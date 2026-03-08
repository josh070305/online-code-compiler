const express = require("express");
const authRequired = require("../middleware/auth");
const requireRole = require("../middleware/requireRole");
const validate = require("../middleware/validate");
const { problemSchema } = require("../utils/validators");
const {
  listProblems,
  getProblem,
  createProblem,
  updateProblem,
  deleteProblem,
} = require("../controllers/problemController");

const router = express.Router();

router.get("/", listProblems);
router.get("/:id", getProblem);
router.post("/", authRequired, requireRole("ADMIN"), validate(problemSchema), createProblem);
router.put("/:id", authRequired, requireRole("ADMIN"), validate(problemSchema), updateProblem);
router.delete("/:id", authRequired, requireRole("ADMIN"), deleteProblem);

module.exports = router;
