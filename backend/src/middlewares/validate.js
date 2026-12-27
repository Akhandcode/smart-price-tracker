const { ZodError } = require("zod");

const validate = (schema, source = 'body') => (req, res, next) => {
  try {
    schema.parse(req[source]);
    next();
  } catch (error) {
    // Check for Zod error by name or constructor
    if (error.constructor.name === "ZodError" || error.name === "ZodError") {
      // Use error.issues instead of error.errors for this Zod version
      const issues = error.issues || error.errors || [];
      
      return res.status(400).json({
        error: "Validation failed",
        details: issues.map((err) => ({
          field: err.path ? err.path.join('.') : "unknown",
          message: err.message,
        })),
      });
    }

    console.error("❌ Unexpected Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};


module.exports = validate;