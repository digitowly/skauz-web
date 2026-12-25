import { Component } from '@angular/core';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { PageBarComponent } from './page-bar.component';

@Component({ template: '' })
class OtherPage {}

@Component({
  imports: [PageBarComponent],
  template: '<page-bar title="Settings" parent="/parent" />',
})
class Page {}

describe('PageBarComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'parent', component: OtherPage },
          { path: 'elsewhere', component: OtherPage },
          { path: 'page', component: Page },
        ]),
      ],
    });
  });

  async function pressBack(harness: RouterTestingHarness) {
    const button =
      harness.routeNativeElement!.querySelector<HTMLButtonElement>('button')!;
    expect(button.getAttribute('aria-label')).toBe('Back');
    button.click();
    await harness.fixture.whenStable();
  }

  it('returns to the page before', async () => {
    const harness = await RouterTestingHarness.create('/elsewhere');
    await harness.navigateByUrl('/page');

    await pressBack(harness);

    expect(TestBed.inject(Location).path()).toBe('/elsewhere');
  });

  it('leads to its parent when the page was opened by its address', async () => {
    const harness = await RouterTestingHarness.create('/page');

    await pressBack(harness);

    expect(TestBed.inject(Router).url).toBe('/parent');
  });
});
