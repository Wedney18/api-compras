import { AppError } from '../models/app-error.js';
import { log } from '../utils/logger.js';

export function notFoundHandler(req, res, next) {
  next(new AppError(`Rota nao encontrada: ${req.method} ${req.path}`, 404));
}

export function errorHandler(error, req, res, next) {
  const requestError = Number.isInteger(error.status) && error.status >= 400 && error.status < 500;
  const statusCode = error instanceof AppError ? error.statusCode : requestError ? error.status : 500;
  if (statusCode === 500) {
    log('middleware', 'request.failed', {
      method: req.method,
      path: req.path,
      error: error.message
    });
  } else {
    log('middleware', 'request.rejected', { method: req.method, path: req.path, statusCode });
  }
  res.status(statusCode).json({
    error: statusCode === 500
      ? 'Erro interno do servidor.'
      : error instanceof AppError ? error.message : 'Requisicao invalida.'
  });
}
