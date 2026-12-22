import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AutosuggestComponent } from '../../../components/autosuggest/autosuggest.component';
import { AutoSuggestEntry } from '../../../components/autosuggest/autosuggest.model';
import { FieldContainerComponent } from '../../../components/forms/field-container/field-container.component';
import { IconComponent } from '../../../components/icon/icon.component';
import { ModalComponent } from '../../../components/modal/modal.component';
import { Coordinate } from '../../../model/coordinate';
import { SpeciesAutosuggestService } from '../../../services/forms/species-autosuggest/species-autosuggest.service';
import { ModalService } from '../../../services/modal/modal.service';
import {
  Occurrence,
  SubmissionStatus,
} from '../../../services/occurrence/occurrence.model';
import { OccurrenceService } from '../../../services/occurrence/occurrence.service';
import {
  EditImpact,
  EditIssue,
  editChanges,
  editFormFrom,
  editImpact,
  editIssue,
  OccurrenceEditForm,
  sendsBackToCheck,
} from '../../../services/occurrence/occurrence-edit/occurrence-edit';
import { OccurrenceLocationMapComponent } from '../../occurrence/occurrence-view/occurrence-location-map/occurrence-location-map.component';
import {
  DETECTION_TYPE_OPTIONS,
  EVIDENCE_TYPE_OPTIONS,
  QUANTITY_OPTIONS,
  SEX_OPTIONS,
} from '../occurrence-form-options';

export enum EditPhase {
  EDITING = 'editing',
  SAVING = 'saving',
  SAVE_FAILED = 'save_failed',
  CHECK_RUNNING = 'check_running',
  CONFIRMING_DELETE = 'confirming_delete',
  DELETING = 'deleting',
  DELETE_FAILED = 'delete_failed',
}

const CONFLICT = 409;

@Component({
  selector: 'edit-occurrence-modal',
  imports: [
    ModalComponent,
    IconComponent,
    FieldContainerComponent,
    AutosuggestComponent,
    OccurrenceLocationMapComponent,
  ],
  templateUrl: './edit-occurrence-modal.component.html',
  styleUrls: [
    '../log-occurrence-modal/log-occurrence-modal.component.scss',
    './edit-occurrence-modal.component.scss',
  ],
})
export class EditOccurrenceModalComponent {
  readonly detectionTypeOptions = DETECTION_TYPE_OPTIONS;
  readonly evidenceTypeOptions = EVIDENCE_TYPE_OPTIONS;
  readonly quantityOptions = QUANTITY_OPTIONS;
  readonly sexOptions = SEX_OPTIONS;

  readonly modalId = input.required<string>();
  readonly occurrence = input.required<Occurrence>();

  readonly saved = output<Occurrence>();
  readonly deleted = output();

  private readonly occurrenceService = inject(OccurrenceService);
  private readonly modalService = inject(ModalService);
  private readonly speciesAutosuggestService = inject(
    SpeciesAutosuggestService,
  );

  readonly speciesEntries = computed(() =>
    this.speciesAutosuggestService.speciesEntries(),
  );

  readonly isOpen = computed(() => this.modalService.isOpen(this.modalId()));

  private readonly original = computed(() => editFormFrom(this.occurrence()));

  readonly form = linkedSignal<OccurrenceEditForm>(() => this.original());

  readonly phase = signal(EditPhase.EDITING);

  readonly isRejected = computed(
    () => this.occurrence().status === SubmissionStatus.REJECTED,
  );

  readonly impact = computed(() =>
    editImpact(this.occurrence(), this.original(), this.form()),
  );

  readonly issue = computed(() => editIssue(this.original(), this.form()));

  readonly sendsBackToCheck = computed(() => sendsBackToCheck(this.impact()));

  readonly isBusy = computed(
    () =>
      this.phase() === EditPhase.SAVING || this.phase() === EditPhase.DELETING,
  );

  readonly canSave = computed(
    () =>
      this.impact() !== EditImpact.NO_CHANGES &&
      this.issue() === undefined &&
      this.form().name.trim() !== '' &&
      !this.isBusy(),
  );

  readonly confidenceLabel = computed(
    () => Math.round(this.form().confidence * 100) + '%',
  );

  readonly locationLabel = computed(() => {
    const { latitude, longitude } = this.form().coordinates;
    return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
  });

  constructor() {
    effect(() => {
      if (!this.isOpen()) return;
      const original = this.original();
      untracked(() => {
        this.form.set(original);
        this.phase.set(EditPhase.EDITING);
      });
    });
  }

  update(changes: Partial<OccurrenceEditForm>) {
    this.form.update((form) => ({ ...form, ...changes }));
    if (
      this.phase() === EditPhase.SAVE_FAILED ||
      this.phase() === EditPhase.CHECK_RUNNING ||
      this.phase() === EditPhase.DELETE_FAILED
    ) {
      this.phase.set(EditPhase.EDITING);
    }
  }

  updateFrom(field: keyof OccurrenceEditForm, event: Event) {
    const value = (event.target as HTMLInputElement).value;
    this.update({
      [field]: field === 'confidence' ? +value : value,
    } as Partial<OccurrenceEditForm>);
  }

  onAutoSuggestChange(input: string) {
    this.speciesAutosuggestService.onChange(input);
    this.update({ name: input });
  }

  onAutoSuggestSelect(entry: AutoSuggestEntry) {
    this.update({ name: entry.label });
  }

  moveTo(coordinate: Coordinate) {
    this.update({ coordinates: coordinate });
  }

  async save() {
    if (!this.canSave()) return;
    this.phase.set(EditPhase.SAVING);
    try {
      const updated = await firstValueFrom(
        this.occurrenceService.update(
          this.occurrence().id,
          editChanges(this.original(), this.form()),
        ),
      );
      this.saved.emit(updated);
      this.close();
    } catch (error) {
      this.phase.set(
        error instanceof HttpErrorResponse && error.status === CONFLICT
          ? EditPhase.CHECK_RUNNING
          : EditPhase.SAVE_FAILED,
      );
    }
  }

  askToDelete() {
    if (!this.isBusy()) this.phase.set(EditPhase.CONFIRMING_DELETE);
  }

  cancelDelete() {
    this.phase.set(EditPhase.EDITING);
  }

  async delete() {
    if (this.isBusy()) return;
    this.phase.set(EditPhase.DELETING);
    try {
      await firstValueFrom(this.occurrenceService.delete(this.occurrence().id));
      this.close();
      this.deleted.emit();
    } catch {
      this.phase.set(EditPhase.DELETE_FAILED);
    }
  }

  close() {
    this.modalService.close(this.modalId());
  }

  protected readonly EditPhase = EditPhase;
  protected readonly EditImpact = EditImpact;
  protected readonly EditIssue = EditIssue;
}
