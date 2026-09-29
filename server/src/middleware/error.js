import multer from 'multer';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const notFound = (req, res) => res.status(404).json({ error: 'Route not found' });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;

  if (err instanceof multer.MulterError) status = 400;
  if (err.name === 'CastError' || err.name === 'ValidationError') status = 400;
  if (err.code === 11000) {
    status = 409;
    message = 'That value already exists';
  }
  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on our side';
  }
  res.status(status).json({ error: message });
}
