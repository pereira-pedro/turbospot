import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Session } from './session';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <header>
      <nav aria-label="Navegação principal">
        <a routerLink="/" class="brand">
          <svg width="35" height="35" viewBox="0 0 36 36" aria-hidden="true">
            <rect width="36" height="36" rx="11" fill="currentColor"/>
            <path d="M7 14Q18 4 29 14M11 19Q18 12 25 19M15 24Q18 21 21 24"
                  fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
          </svg>
          TurboSpot
        </a>
        @if (session.current(); as admin) {
          <a routerLink="/" class="home">Usuários</a>
          <span class="admin">{{ admin.fullname }}</span>
          <button type="button" class="secondary" (click)="session.logout()">Sair</button>
        }
      </nav>
    </header>
    <main><router-outlet /></main>
  `
})
export class App {
  protected readonly session = inject(Session);
}
