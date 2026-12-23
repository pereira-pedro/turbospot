import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/routes';
import { authorize } from './app/session';

bootstrapApplication(App, {
  providers: [provideRouter(routes), provideHttpClient(withInterceptors([authorize]))]
});
