function normalizeOutput(value) {
  return (value || "").replace(/\r\n/g, "\n").trimEnd();
}

module.exports = { normalizeOutput };
