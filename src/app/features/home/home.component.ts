import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UserOccurrencesService } from '../../services/occurrence/user-occurrences/user-occurrences.service';
import { UserProfileService } from '../../services/user/user-data/user-profile.service';
import { ContentContainerComponent } from '../../components/content-container/content-container.component';
import { IconComponent } from '../../components/icon/icon.component';
import {
  IllustrationComponent,
  IllustrationName,
} from '../../components/illustration/illustration.component';
import { SightingListComponent } from '../occurrence/components/sighting-list/sighting-list.component';
import { newestFirst } from '../occurrence/sighting';

const LAST_SIGHTINGS = 3;

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  imports: [
    ContentContainerComponent,
    IconComponent,
    IllustrationComponent,
    RouterLink,
    SightingListComponent,
  ],
})
export class HomeComponent {
  private readonly profileResource = inject(UserProfileService).profileResource;
  private readonly sightings = inject(UserOccurrencesService).resource;

  protected readonly emblems: IllustrationName[] = [
    'group_owls',
    'group_carnivores',
    'group_song',
    'group_hares',
  ];

  protected readonly nickname = computed(() =>
    this.profileResource.hasValue()
      ? this.profileResource.value()?.user?.nickname
      : undefined,
  );
  private readonly ownSightings = computed(() =>
    this.nickname() !== undefined && this.sightings.hasValue()
      ? newestFirst(this.sightings.value() ?? [])
      : [],
  );
  protected readonly lastSightings = computed(() =>
    this.ownSightings().slice(0, LAST_SIGHTINGS),
  );
  protected readonly hasMore = computed(
    () => this.ownSightings().length > LAST_SIGHTINGS,
  );
}
