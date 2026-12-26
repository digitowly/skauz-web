import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Occurrence } from '../../../../services/occurrence/occurrence.model';
import { sightingState } from '../../../../services/occurrence/sighting-state';
import { quantityLabel, roughTime } from '../../sighting';
import { SightingTagComponent } from '../sighting-tag/sighting-tag.component';
import { SpeciesPictureComponent } from '../species-picture/species-picture.component';

@Component({
  selector: 'sighting-list',
  imports: [
    DatePipe,
    RouterLink,
    SightingTagComponent,
    SpeciesPictureComponent,
  ],
  templateUrl: './sighting-list.component.html',
  styleUrl: './sighting-list.component.scss',
})
export class SightingListComponent {
  readonly sightings = input.required<Occurrence[]>();

  protected readonly quantityLabel = quantityLabel;
  protected readonly roughTime = roughTime;
  protected readonly sightingState = sightingState;
}
