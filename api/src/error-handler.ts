import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  const statusCode = error.statusCode ?? 500;

  if (statusCode < 500) {
    return reply.status(statusCode).send(error);
  }

  request.log.error({ err: error }, 'request failed');
  return reply.status(statusCode).send({
    statusCode,
    error: 'Internal Server Error',
    message: 'Something went wrong',
  });
}
