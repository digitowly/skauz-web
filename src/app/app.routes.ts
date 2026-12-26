import { Routes } from '@angular/router';
import { authSpeciesResourceGuard } from './guards/auth-species-resource-guard/auth-species-resource.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'map', pathMatch: 'full' },
  // Addresses used before the tabs were renamed.
  { path: 'home', redirectTo: 'discover', pathMatch: 'full' },
  { path: 'discover/look-up', redirectTo: 'discover/guide', pathMatch: 'full' },
  { path: 'user/occurrences', redirectTo: 'sightings', pathMatch: 'full' },
  {
    path: 'user/occurrence/:id',
    redirectTo: 'sightings/:id',
    pathMatch: 'full',
  },
  {
    path: 'discover',
    loadComponent: () =>
      import('../app/features/home/home.component').then(
        ({ HomeComponent }) => HomeComponent,
      ),
    data: { reuse: true },
  },
  {
    path: 'discover/guide',
    loadComponent: () =>
      import('./features/guide/field-guide/field-guide.component').then(
        ({ FieldGuideComponent }) => FieldGuideComponent,
      ),
  },
  {
    path: 'discover/guide/:group',
    loadComponent: () =>
      import('./features/guide/chapter/chapter.component').then(
        ({ ChapterComponent }) => ChapterComponent,
      ),
  },
  {
    path: 'discover/animal/:animal',
    loadComponent: () =>
      import('./features/guide/animal-page/animal-page.component').then(
        ({ AnimalPageComponent }) => AnimalPageComponent,
      ),
  },
  {
    path: 'map',
    loadComponent: () =>
      import('../app/features/map-view/map-view.component').then(
        ({ MapViewComponent }) => MapViewComponent,
      ),
    data: { reuse: true },
  },
  {
    path: 'user',
    loadComponent: () =>
      import('./features/profile/profile.component').then(
        ({ ProfileComponent }) => ProfileComponent,
      ),
  },
  {
    path: 'user/settings',
    loadComponent: () =>
      import('./features/settings/settings.component').then(
        ({ SettingsComponent }) => SettingsComponent,
      ),
  },
  {
    path: 'sightings/:id',
    loadComponent: () =>
      import('../app/features/occurrence/occurrence-view/occurrence-view.component').then(
        ({ OccurrenceViewComponent }) => OccurrenceViewComponent,
      ),
  },
  {
    path: 'sightings',
    loadComponent: () =>
      import('../app/features/occurrence/occurrences-view/occurrences-view.component').then(
        ({ OccurrencesViewComponent }) => OccurrencesViewComponent,
      ),
  },
  {
    path: 'signup',
    loadComponent: () =>
      import('./features/signup/signup.component').then(
        ({ SignupComponent }) => SignupComponent,
      ),
  },
  {
    path: 'signup/check-inbox',
    loadComponent: () =>
      import('./features/signup/check-inbox/check-inbox.component').then(
        ({ CheckInboxComponent }) => CheckInboxComponent,
      ),
  },
  {
    path: 'privacy',
    loadComponent: () =>
      import('./features/privacy/privacy.component').then(
        ({ PrivacyComponent }) => PrivacyComponent,
      ),
  },
  {
    path: 'species-resources',
    loadComponent: () =>
      import('./features/species-resource/species-resource.component').then(
        ({ SpeciesResourceComponent }) => SpeciesResourceComponent,
      ),
    canActivate: [authSpeciesResourceGuard],
  },
];
