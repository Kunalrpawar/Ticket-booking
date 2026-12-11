import { User } from '../types/api';
import { apiRequest } from './apiClient';

export interface AuthPayload {
  user: User;
  token: string;
}

export const authApi = {
  register(input: { name: string; email: string; password: string }) {
    return apiRequest<AuthPayload>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthHandling: true,
    });
  },
  login(input: { email: string; password: string }) {
    return apiRequest<AuthPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthHandling: true,
    });
  },
  me() {
    return apiRequest<{ user: User }>('/auth/me');
  },
};
