import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Session } from './session';

const authenticated: CanActivateFn = () =>
  !!inject(Session).current() || inject(Router).parseUrl('/auth/login');

const editor = () => import('./editor').then(module => module.Editor);

export const routes: Routes = [
  { path: 'auth/login',
    canActivate: [() => !inject(Session).current() || inject(Router).parseUrl('/')],
    loadComponent: () => import('./login').then(module => module.Login) },
  { path: '', pathMatch: 'full', canActivate: [authenticated],
    loadComponent: () => import('./users-list').then(module => module.UsersList) },
  { path: 'users/create', canActivate: [authenticated], loadComponent: editor },
  { path: 'users/edit/:login', canActivate: [authenticated], loadComponent: editor },
  { path: '**', redirectTo: '' }
];
