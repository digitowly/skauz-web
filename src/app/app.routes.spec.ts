import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { describe, expect, it } from 'vitest';

import { routes } from './app.routes';

@Component({ template: '' })
class PageStub {}

describe('routes', () => {
  it.each([
    ['/home', '/discover'],
    ['/user/occurrences', '/sightings'],
    ['/user/occurrence/fox-1', '/sightings/fox-1'],
  ])('keeps the old address %s working', async (oldUrl, newUrl) => {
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

    await RouterTestingHarness.create(oldUrl);

    expect(TestBed.inject(Router).url).toBe(newUrl);
  });
});
