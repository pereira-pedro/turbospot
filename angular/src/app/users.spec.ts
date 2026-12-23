import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { authorize, Session } from './session';
import { Users } from './users';

let http: HttpTestingController;
let users: Users;
let session: Session;

beforeEach(() => {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [{ provide: Router, useValue: { navigateByUrl: vi.fn() } }, provideHttpClient(withInterceptors([authorize])), provideHttpClientTesting()]
  });
  http = TestBed.inject(HttpTestingController);
  users = TestBed.inject(Users);
  session = TestBed.inject(Session);
});

afterEach(() => {
  http.verify();
  sessionStorage.clear();
  vi.useRealTimers();
});

it('converts the page index once and preserves the server total', async () => {
  const result = users.list(2, 20);
  const request = http.expectOne('/api/users?page=3&pagesize=20');
  request.flush({ data: [], total: 45 });
  expect((await result).total).toBe(45);
});

it('omits blank credentials on edit and clears the session on denial', async () => {
  session.start({ id: 1, fullname: 'Admin', token: crypto.randomUUID(), expiresIn: 60 });
  const result = users.save(2, { fullname: 'Aluno', login: 'aluno', type: 'student' });
  const request = http.expectOne('/api/users/2');
  expect(request.request.headers.has('Authorization')).toBe(true);
  expect(request.request.body.password).toBeUndefined();
  request.flush({}, { status: 403, statusText: 'Denied' });
  await expect(result).rejects.toBeDefined();
  expect(session.current()).toBeNull();
});

it('a renewed session survives the previous timeout and expires on schedule', () => {
  vi.useFakeTimers();
  const identity = { id: 1, fullname: 'Admin', token: crypto.randomUUID() };
  session.start({ ...identity, expiresIn: 1 });
  session.start({ ...identity, expiresIn: 10 });
  vi.advanceTimersByTime(1100);
  expect(session.current()?.id).toBe(1);
  vi.advanceTimersByTime(9000);
  expect(session.current()).toBeNull();
});
