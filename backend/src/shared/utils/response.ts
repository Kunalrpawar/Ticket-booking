import { Response } from 'express';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message: string;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Operation completed successfully',
  statusCode = 200,
): Response {
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
    message,
  };
  return res.status(statusCode).json(payload);
}
