import { DatePipe, formatDate, Location } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  LOCALE_ID,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { ContentContainerComponent } from '../../../components/content-container/content-container.component';
import { IconComponent } from '../../../components/icon/icon.component';
import { EditOccurrenceModalComponent } from '../../modals/edit-occurrence-modal/edit-occurrence-modal.component';
import { ModalService } from '../../../services/modal/modal.service';
import { Occurrence } from '../../../services/occurrence/occurrence.model';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { OccurrenceValidationService } from '../../../services/occurrence/occurrence-validation/occurrence-validation.service';
import {
  canShare,
  nextAction,
  sightingState,
} from '../../../services/occurrence/sighting-state';
import { UserOccurrenceService } from '../../../services/occurrence/user-occurrences/user-occurrence.service';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { OccurrencePublicationService } from '../../../services/occurrence/occurrence-publication/occurrence-publication.service';
import { ModalComponent } from '../../../components/modal/modal.component';
import {
  completedChecks,
  OccurrenceValidationIndicatorsComponent,
} from '../components/occurrence-validation-indicators/occurrence-validation-indicators.component';
import { SightingTagComponent } from '../components/sighting-tag/sighting-tag.component';
import { SpeciesPictureComponent } from '../components/species-picture/species-picture.component';
import { animalLink } from '../../guide/animal-link';
import { formatCoordinates, observationFacts, roughTime } from '../sighting';
import { OccurrenceLocationMapComponent } from './occurrence-location-map/occurrence-location-map.component';

@Component({
  selector: 'occurrence-view',
  imports: [
    ContentContainerComponent,
    DatePipe,
    EditOccurrenceModalComponent,
    IconComponent,
    ModalComponent,
    OccurrenceLocationMapComponent,
    OccurrenceValidationIndicatorsComponent,
    SightingTagComponent,
    SpeciesPictureComponent,
  ],
  templateUrl: './occurrence-view.component.html',
  styleUrl: './occurrence-view.component.scss',
})
export class OccurrenceViewComponent {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly modalService = inject(ModalService);
  private readonly locale = inject(LOCALE_ID);
  private readonly userProfileService = inject(UserProfileService);
  private readonly userOccurrenceService = inject(UserOccurrenceService);
  private readonly userOccurrencesService = inject(UserOccurrencesService);
  protected readonly validationService = inject(OccurrenceValidationService);
  protected readonly publicationService = inject(OccurrencePublicationService);
  private validationReloadPending = false;

  private readonly params = toSignal(this.activatedRoute.params, {
    initialValue: { id: '' },
  });

  protected readonly occurrence = computed<Occurrence | undefined>(() => {
    const occurrence = this.userOccurrenceService.resource.value();
    const validationResult = this.validationService.resource.value();

    if (
      !occurrence ||
      this.validationService.resource.status() !== 'resolved' ||
      validationResult?.id !== occurrence.id
    ) {
      return occurrence;
    }

    return { ...occurrence, status: validationResult.status };
  });
  /** Whose sighting it is shows once the profile is known. */
  protected readonly isLoading = computed(
    () =>
      (this.userOccurrenceService.resource.isLoading() &&
        !this.userOccurrenceService.resource.value()) ||
      this.userProfileService.profileResource.status() === 'loading',
  );
  protected readonly pageTitle = computed(
    () =>
      this.occurrence()?.submitted_name ||
      $localize`:@@occurrenceDetailTitle:Occurrence details`,
  );
  /** Anyone can open a public sighting, but only its author can change it. */
  protected readonly isOwner = computed(() => {
    const profile = this.userProfileService.profileResource;
    if (!['resolved', 'local', 'reloading'].includes(profile.status())) {
      return false;
    }
    const userId = profile.value()?.user?.id;
    return !!userId && userId === this.occurrence()?.author?.id;
  });
  protected readonly editModalId = 'edit-occurrence';
  protected readonly publishModalId = 'publish-occurrence';
  protected readonly verifyModalId = 'verify-occurrence';

  protected readonly state = computed(() => {
    const occurrence = this.occurrence();
    return occurrence && sightingState(occurrence);
  });
  protected readonly nextAction = computed(() => {
    const occurrence = this.occurrence();
    return occurrence ? nextAction(occurrence) : null;
  });
  protected readonly canShare = computed(() => {
    const occurrence = this.occurrence();
    return !!occurrence && canShare(occurrence);
  });
  protected readonly facts = computed(() => {
    const occurrence = this.occurrence();
    return occurrence ? observationFacts(occurrence) : [];
  });
  protected readonly coordinates = computed(() => {
    const occurrence = this.occurrence();
    return occurrence
      ? formatCoordinates(occurrence.coordinates, this.locale)
      : '';
  });
  protected readonly species = computed(() => {
    const { species, scientific_name } = this.occurrence() ?? {};
    return species && scientific_name
      ? { ...species, binomial_name: scientific_name }
      : null;
  });
  protected readonly observerName = computed(() =>
    this.isOwner()
      ? $localize`:@@sightingYou:You`
      : (this.occurrence()?.author?.nickname ?? ''),
  );
  protected readonly visibility = computed(() => {
    if (!this.isOwner()) return $localize`:@@sightingSkauzScout:Skauz scout`;
    if (this.occurrence()?.is_visible) {
      return $localize`:@@sightingIsPublic:Public. Anyone can see it`;
    }
    return this.nextAction() === 'fix'
      ? $localize`:@@sightingIsPrivate:Private. Only you can see it`
      : $localize`:@@sightingUntilShared:Private until you share it`;
  });
  protected readonly checksExplained = computed(() => {
    const occurrence = this.occurrence();
    switch (this.state()) {
      case 'verified':
        return completedChecks(occurrence!.status) === 5
          ? $localize`:@@checksPassed:Name and place checked. This record counts for science.`
          : $localize`:@@checksPartlyPassed:Name checked, and the place as far as Skauz knows it.`;
      case 'checking':
        return $localize`:@@checksRunning:Skauz is checking the name and the place.`;
      case 'place-not-checked':
        return $localize`:@@checksPlaceNotChecked:Name checked. Skauz couldn't check the place. You can share the sighting once that worked.`;
      case 'needs-fix':
        return $localize`:@@checksFailed:Skauz couldn't confirm this animal at this place. You can keep the sighting as it is. It then stays private and can't be shared.`;
      case 'not-checked':
        return $localize`:@@checksNotStarted:Not checked yet. You can share a sighting once it's checked.`;
      case 'to-name':
        return $localize`:@@checksNeedName:Skauz can check the sighting once it has a name.`;
      default:
        return $localize`:@@checksUnavailable:The checks aren't available right now.`;
    }
  });
  protected readonly observedTime = computed(() => {
    const occurrence = this.occurrence();
    if (!occurrence) return '';
    const { time_start, time_end, observed_at } = occurrence;
    const format = new Intl.DateTimeFormat(this.locale, {
      timeStyle: 'short',
      timeZone: 'UTC',
    });
    const time = (value: string) =>
      new Date(`1970-01-01T${value.slice(0, 5)}Z`);
    return (
      roughTime(occurrence) ??
      (time_start && time_end
        ? format.formatRange(time(time_start), time(time_end))
        : formatDate(observed_at, 'shortTime', this.locale))
    );
  });

  /** Set after a tap on sharing while the check still runs. */
  private readonly triedToShare = signal('');
  protected readonly sharesTooEarly = computed(
    () =>
      this.nextAction() === 'share' &&
      !this.canShare() &&
      this.triedToShare() === this.occurrence()?.id,
  );

  constructor() {
    effect(() => {
      const id = this.params().id;
      untracked(() => {
        if (this.userOccurrenceService.id() === id) {
          this.userOccurrenceService.resource.reload();
        } else {
          this.userOccurrenceService.id.set(id);
        }
      });
    });

    effect(() => {
      const validationStatus = this.validationService.resource.status();
      const validationResult = this.validationService.resource.value();
      const occurrenceStatus = this.userOccurrenceService.resource.status();

      if (
        validationStatus !== 'resolved' ||
        validationResult?.id !== this.userOccurrenceService.id()
      ) {
        this.validationReloadPending = false;
        return;
      }

      if (!this.validationReloadPending) {
        this.validationReloadPending =
          this.userOccurrenceService.resource.reload();
        return;
      }

      if (occurrenceStatus === 'resolved') {
        this.validationService.resource.set(undefined);
        this.validationReloadPending = false;
      }
    });
  }

  protected openEdit(): void {
    this.modalService.open(this.editModalId);
  }

  protected reloadAfterEdit(): void {
    this.userOccurrenceService.resource.reload();
    this.userOccurrencesService.resource.reload();
  }

  protected askToVerify(): void {
    this.modalService.open(this.verifyModalId, 'compact');
  }

  protected verify(): void {
    const occurrence = this.occurrence();
    if (occurrence) this.validationService.validate(occurrence);
    this.closeDialog(this.verifyModalId);
  }

  protected askToPublish(): void {
    if (!this.canShare()) {
      this.triedToShare.set(this.occurrence()?.id ?? '');
      return;
    }
    this.modalService.open(this.publishModalId, 'compact');
  }

  protected openSpecies(): void {
    const species = this.species();
    if (species) {
      void this.router.navigateByUrl(animalLink(species.binomial_name));
    }
  }

  protected closeDialog(modalId: string): void {
    this.modalService.close(modalId);
  }

  protected async publish(): Promise<void> {
    const occurrence = this.occurrence();
    if (!occurrence || !(await this.publicationService.publish(occurrence))) {
      return;
    }
    this.closeDialog(this.publishModalId);
    this.reloadAfterVisibilityChange();
  }

  protected async unpublish(): Promise<void> {
    const occurrence = this.occurrence();
    if (occurrence && (await this.publicationService.unpublish(occurrence))) {
      this.reloadAfterVisibilityChange();
    }
  }

  /** Back where the reader came from, or to the list when the page was opened directly. */
  protected goBack(): void {
    if (this.router.lastSuccessfulNavigation()?.previousNavigation) {
      this.location.back();
    } else {
      void this.router.navigate(['/sightings']);
    }
  }

  protected leaveAfterDelete(): void {
    this.userOccurrencesService.resource.reload();
    this.userProfileService.profileResource.reload();
    void this.router.navigate(['/sightings']);
  }

  protected reloadAfterVisibilityChange(): void {
    this.userOccurrenceService.resource.reload();
    this.userOccurrencesService.resource.reload();
  }
}
