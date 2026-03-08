const express = require("express");
const { searchProblems, suggest } = require("../controllers/searchController");

const router = express.Router();

router.get("/problems", searchProblems);
router.get("/suggest", suggest);

module.exports = router;
