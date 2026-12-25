import { DatePipe, Location } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';

import { ContentContainerComponent } from '../../../components/content-container/content-container.component';
import { IconComponent } from '../../../components/icon/icon.component';
import { EditOccurrenceModalComponent } from '../../modals/edit-occurrence-modal/edit-occurrence-modal.component';
import { ModalService } from '../../../services/modal/modal.service';
import {
  Occurrence,
  SubmissionStatus,
} from '../../../services/occurrence/occurrence.model';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { OccurrenceValidationService } from '../../../services/occurrence/occurrence-validation/occurrence-validation.service';
import { UserOccurrenceService } from '../../../services/occurrence/user-occurrences/user-occurrence.service';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { OccurrencePublicationService } from '../../../services/occurrence/occurrence-publication/occurrence-publication.service';
import { ModalComponent } from '../../../components/modal/modal.component';
import {
  completedChecks,
  OccurrenceValidationIndicatorsComponent,
} from '../components/occurrence-validation-indicators/occurrence-validation-indicators.component';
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
  ],
  templateUrl: './occurrence-view.component.html',
  styleUrl: './occurrence-view.component.scss',
})
export class OccurrenceViewComponent {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly modalService = inject(ModalService);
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
  protected readonly isLoading = computed(
    () =>
      this.userOccurrenceService.resource.isLoading() &&
      !this.userOccurrenceService.resource.value(),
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
  protected readonly SubmissionStatus = SubmissionStatus;
  protected readonly editModalId = 'edit-occurrence';
  protected readonly publishModalId = 'publish-occurrence';
  protected readonly verifyModalId = 'verify-occurrence';
  protected readonly unpublishModalId = 'unpublish-occurrence';
  protected readonly status = computed<OccurrenceStatusView | undefined>(
    () => {
      const occurrence = this.occurrence();
      return occurrence && statusView(occurrence);
    },
  );
  protected readonly action = computed<OccurrenceAction>(() => {
    const occurrence = this.occurrence();
    if (!occurrence || !this.isOwner()) return 'none';
    if (occurrence.is_visible) return 'unpublish';
    if (this.publicationService.canPublish(occurrence)) return 'publish';
    switch (occurrence.status) {
      case SubmissionStatus.DRAFT:
        return 'verify';
      case SubmissionStatus.REJECTED:
        return 'fix';
      case SubmissionStatus.IN_REVIEW:
      case SubmissionStatus.NAME_VERIFIED:
        return 'checking';
      default:
        return 'none';
    }
  });
  protected readonly confidencePercentage = computed(() =>
    Math.round((this.occurrence()?.confidence ?? 0) * 100),
  );

  private readonly title = viewChild<ElementRef<HTMLElement>>('title');
  protected readonly titleScrolledAway = signal(false);

  constructor() {
    this.watchTitle();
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

  protected displayValue(value: string | null | undefined): string {
    return (
      value?.replaceAll('_', ' ').trim() ||
      $localize`:@@occurrenceNotProvided:Not provided`
    );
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
    this.modalService.open(this.publishModalId, 'compact');
  }

  protected askToUnpublish(): void {
    this.modalService.open(this.unpublishModalId, 'compact');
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
      this.closeDialog(this.unpublishModalId);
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

  private watchTitle(): void {
    let observer: IntersectionObserver | undefined;
    effect(() => {
      const title = this.title()?.nativeElement;
      observer?.disconnect();
      this.titleScrolledAway.set(false);
      if (!title || typeof IntersectionObserver === 'undefined') return;
      observer = new IntersectionObserver(([entry]) =>
        // Only a title above the viewport has been scrolled past.
        this.titleScrolledAway.set(
          !entry.isIntersecting && entry.boundingClientRect.top < 0,
        ),
      );
      observer.observe(title);
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}

type OccurrenceAction =
  | 'verify'
  | 'fix'
  | 'checking'
  | 'publish'
  | 'unpublish'
  | 'none';

interface OccurrenceStatusView {
  tone: 'ok' | 'info' | 'warning' | 'danger' | 'quiet';
  title: string;
  message: string;
  showsChecks: boolean;
}

/** One status block that says what the sighting needs from its observer. */
function statusView(occurrence: Occurrence): OccurrenceStatusView {
  const checks = completedChecks(occurrence.status);
  switch (occurrence.status) {
    case SubmissionStatus.DRAFT:
      return {
        tone: 'warning',
        title: $localize`:@@occurrenceStateDraftTitle:Not checked yet`,
        message: $localize`:@@occurrenceStateDraftMessage:Start the check when you're ready. It stays private until you share it.`,
        showsChecks: false,
      };
    case SubmissionStatus.IN_REVIEW:
    case SubmissionStatus.NAME_VERIFIED:
      return {
        tone: 'info',
        title: $localize`:@@occurrenceStateCheckingTitle:Checking · ${checks}:checks: of 4`,
        message: $localize`:@@occurrenceStateCheckingMessage:Stays private while we check name and place.`,
        showsChecks: true,
      };
    case SubmissionStatus.REJECTED:
      return {
        tone: 'danger',
        title: $localize`:@@occurrenceStateRejectedTitle:Needs a fix`,
        message: $localize`:@@occurrenceStateRejectedMessage:It didn't pass the checks. Correct the species or move the pin, then save to have it checked again.`,
        showsChecks: true,
      };
    case SubmissionStatus.DELETED:
    case SubmissionStatus.UNKNOWN:
      return {
        tone: 'quiet',
        title: $localize`:@@occurrenceStateUnavailableTitle:Status unavailable`,
        message: $localize`:@@occurrenceStateUnavailableMessage:This sighting can't be shared right now.`,
        showsChecks: false,
      };
    default:
      return occurrence.is_visible
        ? {
            tone: 'ok',
            title: $localize`:@@occurrenceStatePublicTitle:Verified · public`,
            message: $localize`:@@occurrenceStatePublicMessage:Anyone can see this sighting and its location.`,
            showsChecks: checks < 4,
          }
        : {
            tone: 'ok',
            title: $localize`:@@occurrenceStatePrivateTitle:Verified · private`,
            message: $localize`:@@occurrenceStatePrivateMessage:Ready to share. It stays private until you choose.`,
            showsChecks: checks < 4,
          };
  }
}
