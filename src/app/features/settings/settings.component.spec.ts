import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsComponent } from './settings.component';
import { UiThemeService } from '../../services/ui-theme/ui-theme.service';

describe('SettingsComponent', () => {
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [provideRouter([])],
    });
    const fixture = TestBed.createComponent(SettingsComponent);
    fixture.detectChanges();
    element = fixture.nativeElement;
  });

  it('changes the theme', () => {
    const choose = vi.spyOn(TestBed.inject(UiThemeService), 'choose');
    const buttons = Array.from(
      element.querySelectorAll<HTMLButtonElement>('segmented-control button'),
    );
    expect(buttons.map((button) => button.textContent!.trim())).toEqual([
      'System',
      'Dark',
      'Light',
    ]);

    buttons[1].click();

    expect(choose).toHaveBeenCalledExactlyOnceWith('dark');
  });

  it('links to the privacy page', () => {
    expect(element.querySelector('a[href="/privacy"]')).not.toBeNull();
  });
});
