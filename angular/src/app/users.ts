import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Identity } from './session';

export const roles = { admin: 'Administrador', teacher: 'Professor', student: 'Aluno' };
export interface User {
  id: number;
  fullname: string;
  login: string;
  type: keyof typeof roles;
}

export function failure(error: unknown) {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 429) return 'Muitas tentativas. Aguarde um momento.';
    if (typeof error.error?.message === 'string') return error.error.message;
  }
  return 'Não foi possível concluir a operação. Tente novamente.';
}

@Injectable({ providedIn: 'root' })
export class Users {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/users';

  login(data: { login: string; password: string }) {
    return firstValueFrom(this.http.post<Identity & { expiresIn: number }>(this.url + '/login', data));
  }

  list(pageIndex: number, pageSize: number) {
    return firstValueFrom(this.http.get<{ data: User[]; total: number }>(this.url, {
      params: { page: pageIndex + 1, pagesize: pageSize }
    }));
  }

  async get(login: string) {
    const [user] = await firstValueFrom(this.http.get<User[]>(this.url + '/' + encodeURIComponent(login)));
    if (!user) throw new Error('Usuário não encontrado');
    return user;
  }

  save(id: number | undefined, user: Omit<User, 'id'> & { password?: string; networkPassword?: string }) {
    return firstValueFrom(id ? this.http.put(this.url + '/' + id, user) : this.http.post(this.url, user));
  }

  remove(id: number) {
    return firstValueFrom(this.http.delete(this.url + '/' + id));
  }
}
