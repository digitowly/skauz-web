import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';

import { routes } from './app.routes';

@Component({ template: '' })
class PageStub {}

async function urlAfterOpening(url: string) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(
        routes.map((route) =>
          route.loadComponent
            ? { path: route.path, component: PageStub }
            : route,
        ),
      ),
    ],
  });
  await RouterTestingHarness.create(url);
  return TestBed.inject(Router).url;
}

describe('routes', () => {
  it('opens on the map', async () => {
    expect(await urlAfterOpening('/')).toBe('/map');
  });

  it.each([
    ['/home', '/discover'],
    ['/discover/look-up?q=owl', '/discover/guide?q=owl'],
    ['/user/occurrences', '/sightings'],
    ['/user/occurrence/fox-1', '/sightings/fox-1'],
  ])('keeps the old address %s working', async (oldUrl, newUrl) => {
    expect(await urlAfterOpening(oldUrl)).toBe(newUrl);
  });
});
