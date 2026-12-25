import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserOccurrencesService } from '../../../services/occurrence/user-occurrences/user-occurrences.service';
import { UserProfileService } from '../../../services/user/user-data/user-profile.service';
import { ModalService } from '../../../services/modal/modal.service';
import { SubmittedOccurrencesComponent } from '../submitted-occurrences/submitted-occurrences.component';
import { ContentContainerComponent } from '../../../components/content-container/content-container.component';
import { IconComponent } from '../../../components/icon/icon.component';
import { LogOccurrenceModalComponent } from '../../modals/log-occurrence-modal/log-occurrence-modal.component';

@Component({
  selector: 'occurrences-view',
  imports: [
    SubmittedOccurrencesComponent,
    ContentContainerComponent,
    IconComponent,
    LogOccurrenceModalComponent,
    RouterLink,
  ],
  templateUrl: './occurrences-view.component.html',
  styleUrl: './occurrences-view.component.scss',
})
export class OccurrencesViewComponent {
  private readonly modalService = inject(ModalService);
  private readonly profile = inject(UserProfileService).profileResource;

  protected readonly isSignedOut = computed(
    () => this.profile.status() === 'resolved' && this.profile.value() === null,
  );

  protected readonly logModalId = 'sightings-log-occurrence';

  constructor() {
    inject(UserOccurrencesService).resource.reload();
  }

  protected openLog(): void {
    this.modalService.open(this.logModalId);
  }
}
