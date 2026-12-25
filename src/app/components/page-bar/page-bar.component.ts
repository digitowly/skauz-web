import { Component, inject, input } from '@angular/core';
import { Location } from '@angular/common';
import { Router } from '@angular/router';
import { IconComponent } from '../icon/icon.component';

/** The bar of a page that was opened from another one. */
@Component({
  selector: 'page-bar',
  imports: [IconComponent],
  templateUrl: './page-bar.component.html',
  styleUrl: './page-bar.component.scss',
})
export class PageBarComponent {
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  readonly title = input.required<string>();
  /** Where the arrow leads when the page was opened by its address. */
  readonly parent = input.required<string>();

  private readonly hasPreviousRoute =
    (this.router.currentNavigation() ?? this.router.lastSuccessfulNavigation())
      ?.previousNavigation != null;

  goBack(): void {
    if (this.hasPreviousRoute) {
      this.location.back();
    } else {
      this.router.navigateByUrl(this.parent());
    }
  }
}
