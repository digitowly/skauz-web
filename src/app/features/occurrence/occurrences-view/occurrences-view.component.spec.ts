import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { OccurrencesViewComponent } from './occurrences-view.component';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { ModalService } from '../../../services/modal/modal.service';

describe('OccurrencesViewComponent', () => {
  let component: OccurrencesViewComponent;
  let fixture: ComponentFixture<OccurrencesViewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OccurrencesViewComponent],
      providers: [
        provideRouter([]),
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
    fixture.nativeElement.querySelector('[data-test-id="sightings-log"]').click();
    expect(modals.isOpen('sightings-log-occurrence')).toBe(true);
  });
});
