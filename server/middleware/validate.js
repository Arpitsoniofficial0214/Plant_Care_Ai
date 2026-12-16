const { ZodError } = require('zod');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      req[source] = parsed;
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const message = err.errors
          .map((e) => (e.path.length ? `${e.path.join('.')}: ${e.message}` : e.message))
          .join('; ');
        return res.status(400).json({
          success: false,
          data: null,
          error: message,
        });
      }
      return next(err);
    }
  };
}

module.exports = { validate };
