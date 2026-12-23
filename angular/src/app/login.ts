import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Session } from './session';
import { failure, Users } from './users';

@Component({
  imports: [ReactiveFormsModule],
  template: `
    <section class="panel login">
      <p class="eyebrow">Administração de rede</p>
      <h1>Entrar no sistema</h1>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <label>Login do usuário
          <input formControlName="login" autocomplete="username" required maxlength="16">
        </label>
        <label>Senha
          <input formControlName="password" type="password" autocomplete="current-password" required>
        </label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button type="submit" [disabled]="busy() || form.invalid">{{ busy() ? 'Entrando…' : 'Entrar' }}</button>
      </form>
    </section>
  `
})
export class Login {
  private readonly users = inject(Users);
  private readonly session = inject(Session);
  private readonly router = inject(Router);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    login: ['', Validators.required], password: ['', Validators.required]
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected async submit() {
    if (this.busy() || this.form.invalid) return;
    this.busy.set(true);
    this.error.set('');
    try {
      this.session.start(await this.users.login(this.form.getRawValue()));
      await this.router.navigateByUrl('/');
    } catch (error) {
      this.error.set(failure(error));
    } finally {
      this.busy.set(false);
    }
  }
}
