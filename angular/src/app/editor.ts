import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Session } from './session';
import { failure, roles, User, Users } from './users';

@Component({
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './editor.html'
})
export class Editor {
  private readonly users = inject(Users);
  private readonly router = inject(Router);
  private readonly session = inject(Session);
  private readonly login = inject(ActivatedRoute).snapshot.paramMap.get('login');
  protected readonly editing = this.login !== null;
  protected readonly roles = Object.entries(roles);
  protected readonly original = signal<User | undefined>(undefined);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    fullname: ['', [Validators.required, Validators.maxLength(64)]],
    login: ['', [Validators.required, Validators.pattern(/^[a-zA-Z0-9._-]{1,16}$/)]],
    type: ['student' as User['type'], Validators.required],
    password: ['', this.editing ? [Validators.minLength(8)] : [Validators.required, Validators.minLength(8)]],
    confirmation: [''],
    networkPassword: [''],
    networkConfirmation: ['']
  }, {
    validators: group => {
      const { password, confirmation, networkPassword, networkConfirmation, type } = group.value;
      if (password !== confirmation) return { mismatch: true };
      if (type !== 'admin') return null;
      if (networkPassword !== networkConfirmation) return { networkMismatch: true };
      if (networkPassword && (networkPassword.length < 8 || networkPassword === password)) {
        return { networkInvalid: true };
      }
      return null;
    }
  });

  constructor() {
    if (this.login) {
      const login = this.login;
      void this.run(async () => {
        const user = await this.users.get(login);
        this.original.set(user);
        this.form.patchValue(user);
      });
    }
  }

  private async run(action: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await action();
    } catch (error) {
      this.error.set(failure(error));
    } finally {
      this.busy.set(false);
    }
  }

  protected save() {
    if (this.form.invalid || (this.editing && !this.original())) return;
    const { fullname, login, type, password, networkPassword } = this.form.getRawValue();
    if (this.original() && this.original()?.type !== 'admin' && type === 'admin' && !password) {
      this.error.set('Informe uma nova senha para conceder acesso administrativo.');
      return;
    }
    const id = this.original()?.id;
    void this.run(async () => {
      await this.users.save(id, {
        fullname, login, type, ...(password ? { password } : {}),
        ...(type === 'admin' && networkPassword ? { networkPassword } : {})
      });
      if (password && id === this.session.current()?.id) this.session.logout();
      else await this.router.navigateByUrl('/');
    });
  }

  protected remove(user: User) {
    void this.run(async () => {
      await this.users.remove(user.id);
      await this.router.navigateByUrl('/');
    });
  }

  protected canDelete(user: User) {
    return user.id !== this.session.current()?.id;
  }
}
