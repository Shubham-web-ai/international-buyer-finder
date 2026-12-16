import mongoose from 'mongoose';

/**
 * Middleware factory to validate a MongoDB ObjectId route param.
 * Usage: router.get('/:id', validateObjectId('id'), handler)
 */
export function validateObjectId(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ message: `Invalid ${paramName} format.` });
    }
    next();
  };
}
