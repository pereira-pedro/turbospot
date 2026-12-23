import { Component, inject, signal } from '@angular/core';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { RouterLink } from '@angular/router';
import { failure, roles, User, Users } from './users';

function paginatorLabels() {
  const labels = new MatPaginatorIntl();
  labels.itemsPerPageLabel = 'Por página';
  labels.previousPageLabel = 'Página anterior';
  labels.nextPageLabel = 'Próxima página';
  labels.getRangeLabel = (index, size, total) =>
    (index * size + 1) + ' – ' + Math.min((index + 1) * size, total) + ' de ' + total;
  return labels;
}

@Component({
  imports: [RouterLink, MatPaginator],
  providers: [{ provide: MatPaginatorIntl, useFactory: paginatorLabels }],
  template: `
    <div class="section-title">
      <div><p class="eyebrow">Gestão de acesso</p><h1>Usuários</h1></div>
      <a routerLink="/users/create" class="button">+ Novo usuário</a>
    </div>
    <section class="panel list" [attr.aria-busy]="busy()">
      @if (error()) {
        <div class="empty" role="alert">{{ error() }}
          <button (click)="load(index(), size())">Tentar novamente</button>
        </div>
      } @else if (rows().length) {
        <table>
          <thead><tr><th>Nome completo</th><th>Login</th><th>Tipo</th></tr></thead>
          <tbody>
            @for (user of rows(); track user.id) {
              <tr>
                <td><a [routerLink]="['/users/edit', user.login]">{{ user.fullname }}</a></td>
                <td>{{ user.login }}</td><td><span class="badge">{{ roles[user.type] }}</span></td>
              </tr>
            }
          </tbody>
        </table>
        <mat-paginator aria-label="Páginas de usuários" [length]="total()" [pageIndex]="index()"
          [pageSize]="size()" [pageSizeOptions]="[10,20,50]" [disabled]="busy()"
          (page)="load($event.pageIndex, $event.pageSize)" />
      } @else {
        <p class="empty" role="status">{{ busy() ? 'Carregando…' : 'Nenhum usuário cadastrado.' }}</p>
      }
    </section>
  `
})
export class UsersList {
  private readonly users = inject(Users);
  protected readonly roles = roles;
  protected readonly rows = signal<User[]>([]);
  protected readonly index = signal(0);
  protected readonly size = signal(20);
  protected readonly total = signal(0);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    void this.load(this.index(), this.size());
  }

  protected async load(index: number, size: number) {
    this.busy.set(true);
    this.error.set('');
    this.index.set(index);
    this.size.set(size);
    try {
      const result = await this.users.list(index, size);
      this.total.set(result.total);
      this.rows.set(result.data);
    } catch (error) {
      this.error.set(failure(error));
    } finally {
      this.busy.set(false);
    }
  }
}
