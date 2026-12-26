import { Component, computed, input } from '@angular/core';
import { IconComponent } from '../../../../components/icon/icon.component';
import { IconName } from '../../../../services/icon-registry/icon-registry.model';
import { SightingState } from '../../../../services/occurrence/sighting-state';

const TAGS: Record<SightingState, { label: string; icon?: IconName }> = {
  verified: { label: $localize`:@@sightingVerified:Verified`, icon: 'check' },
  checking: {
    label: $localize`:@@sightingsStatusChecking:Checking`,
    icon: 'clock',
  },
  'place-not-checked': {
    label: $localize`:@@sightingPlaceNotChecked:Place not checked`,
  },
  'needs-fix': {
    label: $localize`:@@sightingsStatusNeedsFix:Needs a fix`,
    icon: 'warning',
  },
  'not-checked': { label: $localize`:@@sightingsStatusNotChecked:Not checked` },
  'to-name': { label: $localize`:@@sightingToName:To name` },
  unavailable: { label: $localize`:@@sightingsStatusUnavailable:Unavailable` },
};

@Component({
  selector: 'sighting-tag',
  imports: [IconComponent],
  template: `
    @if (tag().icon; as icon) {
      <app-icon [name]="icon" size="size-xsmall" aria-hidden="true" />
    }
    <span>{{ tag().label }}</span>
  `,
  styleUrl: './sighting-tag.component.scss',
  host: { '[attr.data-state]': 'state()' },
})
export class SightingTagComponent {
  readonly state = input.required<SightingState>();
  protected readonly tag = computed(() => TAGS[this.state()]);
}
