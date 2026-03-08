const AppError = require("../utils/AppError");

function validate(schema, source = "body") {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req[source]);
    if (!parsed.success) {
      return next(new AppError(parsed.error.issues.map((i) => i.message).join(", "), 400));
    }
    req[source] = parsed.data;
    return next();
  };
}

module.exports = validate;
