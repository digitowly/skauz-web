import { Component, computed, effect, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { Occurrence } from '../../../services/occurrence/occurrence.model';
import { IconComponent } from '../../../components/icon/icon.component';
import { SightingTagComponent } from '../components/sighting-tag/sighting-tag.component';
import { SpeciesPictureComponent } from '../components/species-picture/species-picture.component';
import {
  newestFirst,
  quantityLabel,
  roughTime,
  sightingState,
} from '../sighting';
import { OccurrenceValidationService } from '../../../services/occurrence/occurrence-validation/occurrence-validation.service';

@Component({
  selector: 'submitted-occurrences',
  imports: [
    IconComponent,
    DatePipe,
    RouterLink,
    SightingTagComponent,
    SpeciesPictureComponent,
  ],
  templateUrl: './submitted-occurrences.component.html',
  styleUrl: './submitted-occurrences.component.scss',
})
export class SubmittedOccurrencesComponent {
  private readonly userOccurrencesService = inject(UserOccurrencesService);
  private validationReloadPending = false;
  private readonly validationService = inject(OccurrenceValidationService);

  protected readonly hasLoadedOccurrences = computed(
    () => this.userOccurrencesService.resource.status() === 'resolved',
  );

  protected readonly hasLoadError = computed(
    () => this.userOccurrencesService.resource.status() === 'error',
  );

  protected readonly isLoading = computed(() => {
    const status = this.userOccurrencesService.resource.status();
    return status === 'loading' || status === 'reloading';
  });

  protected readonly occurrences = computed<Occurrence[]>(() => {
    if (this.hasLoadError()) return [];
    const occurrences = newestFirst(
      this.userOccurrencesService.resource.value() || [],
    );
    if (this.validationService.resource.status() !== 'resolved') {
      return occurrences;
    }

    const result = this.validationService.resource.value();
    if (!result) return occurrences;

    return occurrences.map((occurrence) =>
      occurrence.id === result.id
        ? { ...occurrence, status: result.status }
        : occurrence,
    );
  });

  protected readonly quantityLabel = quantityLabel;
  protected readonly roughTime = roughTime;
  protected readonly sightingState = sightingState;

  constructor() {
    effect(() => {
      const validationStatus = this.validationService.resource.status();
      const occurrencesStatus = this.userOccurrencesService.resource.status();

      if (validationStatus !== 'resolved') {
        this.validationReloadPending = false;
        return;
      }

      if (!this.validationReloadPending) {
        this.validationReloadPending =
          this.userOccurrencesService.resource.reload();
        return;
      }

      if (occurrencesStatus === 'resolved') {
        this.validationService.resource.set(undefined);
        this.validationReloadPending = false;
      }
    });
  }

  protected reloadOccurrences(): void {
    this.userOccurrencesService.resource.reload();
  }
}
