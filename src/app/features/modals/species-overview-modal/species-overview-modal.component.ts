import { TitleCasePipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { ModalComponent } from '../../../components/modal/modal.component';
import { SourceLinkComponent } from '../../../components/source-link/source-link.component';
import { SpeciesProfile } from '../../../services/species-content/species-content.model';
import { ImageSource } from '../../../model/image';

@Component({
  selector: 'species-overview-modal',
  imports: [ModalComponent, SourceLinkComponent, TitleCasePipe],
  templateUrl: './species-overview-modal.component.html',
  styleUrl: './species-overview-modal.component.scss',
})
export class SpeciesOverviewModalComponent {
  readonly modalId = input.required<string>();

  readonly isLoading = input(false);

  readonly title = input('');

  readonly profile = input<SpeciesProfile | null>(null);

  readonly handleClose = output();

  readonly heroImage = computed<ImageSource | null>(() => {
    const image = this.profile()?.header_image;
    if (!image) return null;
    return {
      url: image.url,
      alt: image.description ?? '',
      origin: image.origin,
      photographer: image.photographer ?? '',
      photographer_url: image.photographer_url ?? '',
      creditLine: image.credit_line ?? '',
      sourceUrl: image.source_url ?? '',
    };
  });
}
