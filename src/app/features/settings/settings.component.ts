import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../components/icon/icon.component';
import { PageBarComponent } from '../../components/page-bar/page-bar.component';
import {
  Segment,
  SegmentedControlComponent,
} from '../../components/segmented-control/segmented-control.component';
import {
  ThemeChoice,
  UiThemeService,
} from '../../services/ui-theme/ui-theme.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  imports: [
    IconComponent,
    PageBarComponent,
    RouterLink,
    SegmentedControlComponent,
  ],
})
export class SettingsComponent {
  protected readonly themeService = inject(UiThemeService);

  protected readonly themes: Segment<ThemeChoice>[] = [
    { value: 'system', label: $localize`:@@themeSystem:System` },
    { value: 'dark', label: $localize`:@@themeDark:Dark` },
    { value: 'light', label: $localize`:@@themeLight:Light` },
  ];
}
