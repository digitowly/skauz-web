import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { OccurrencesViewComponent } from './occurrences-view.component';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { ModalService } from '../../../services/modal/modal.service';

describe('OccurrencesViewComponent', () => {
  let component: OccurrencesViewComponent;
  let fixture: ComponentFixture<OccurrencesViewComponent>;
  const profile = signal<object | null>({});

  beforeEach(async () => {
    profile.set({});
    await TestBed.configureTestingModule({
      imports: [OccurrencesViewComponent],
      providers: [
        provideRouter([]),
        {
          provide: UserProfileService,
          useValue: {
            profileResource: { value: profile, status: signal('resolved') },
          },
        },
        {
          provide: UserOccurrencesService,
          useValue: {
            resource: {
              value: signal([]),
              status: signal('resolved'),
              reload: () => false,
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(OccurrencesViewComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the log sheet from the Log button', () => {
    const modals = TestBed.inject(ModalService);
    fixture.nativeElement
      .querySelector('[data-test-id="sightings-log"]')
      .click();
    expect(modals.isOpen('sightings-log-occurrence')).toBe(true);
  });

  it('offers to sign in instead of an empty list when signed out', async () => {
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('submitted-occurrences')).not.toBeNull();

    profile.set(null);
    await fixture.whenStable();

    expect(element.querySelector('a[href="/user"]')).not.toBeNull();
    expect(element.querySelector('submitted-occurrences')).toBeNull();
    expect(element.querySelector('[data-test-id="sightings-log"]')).toBeNull();
  });
});
