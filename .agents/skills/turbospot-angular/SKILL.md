---
name: turbospot-angular
description: Maintain the Portuguese Angular admin UI, standalone components, session guard and interceptor, Material paginator, reactive account editor and browser tests.
---

# Turbospot Angular

Work under `angular/src/app`. The application uses standalone components and lazy routes. Preserve Portuguese labels and errors. Keep the token restricted to same-origin API requests. Exercise the following contracts.

- `routes.ts`, `session.ts`, `login.ts` and `app.ts` restore a session before navigation, clear stale timers on renewal and return to login on logout or access denial.
- `users-list.ts` and `users.ts` convert the Material page index once and bind the API total. Test 45 users at size 20, including distinct IDs on all pages.
- `editor.ts` and `editor.html` load by login and save by numeric ID. Handle the array lookup, blank passwords, explicit resets, confirmation, promotion, failed-save retry and delete cancellation. Keep form values after errors.

Run `npm run lint`, `npm test` and `npm run build` in `angular`. Check the production budget separately. Use the root `tests/run.sh` to exercise Chromium against an isolated HTTPS deployment. Keep generated output and traces out of Git.
