import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  Router,
  RouteReuseStrategy,
  UrlTree,
  withComponentInputBinding,
  withViewTransitions,
} from '@angular/router';

import { routes } from './app.routes';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './interceptors/auth.interceptor';
import { CustomRouteReuseStrategy } from './route-reuse-strategy';
import { provideServiceWorker } from '@angular/service-worker';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withViewTransitions({
        // A page that only changes its search stays where it is.
        onViewTransitionCreated: ({ transition }) => {
          const navigation = inject(Router).currentNavigation();
          const path = (url?: UrlTree) => url?.toString().split('?')[0];
          if (
            path(navigation?.finalUrl) ===
            path(navigation?.previousNavigation?.finalUrl)
          )
            transition.skipTransition();
        },
      }),
      withComponentInputBinding(),
    ),
    { provide: RouteReuseStrategy, useClass: CustomRouteReuseStrategy },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
