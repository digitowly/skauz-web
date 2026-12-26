import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { NavigationComponent } from './features/navigation/navigation.component';
import {
  NavigationEnd,
  NavigationStart,
  Router,
  RouterOutlet,
} from '@angular/router';
import { IconRegistryService } from './services/icon-registry/icon-registry.service';
import { registerIcons } from './icons';
import { BannerComponent } from './components/banner/banner.component';
import { ModalService } from './services/modal/modal.service';
import { GlobalBannerService } from './services/banner/global-banner.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule, NavigationComponent, RouterOutlet, BannerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  protected readonly modalService = inject(ModalService);
  private readonly page = viewChild<ElementRef<HTMLElement>>('page');

  constructor(
    iconRegistry: IconRegistryService,
    private readonly globalBannerService: GlobalBannerService,
  ) {
    registerIcons(iconRegistry);
    this.keepScrollPositions();
  }

  /** The page scrolls inside the layout, which the router doesn't know about. */
  private keepScrollPositions() {
    const router = inject(Router);
    const injector = inject(Injector);
    const positions = new Map<string, number>();
    let goesBack = false;
    let leftPath = '';
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      const page = this.page()?.nativeElement;
      if (!page) return;
      if (event instanceof NavigationStart) {
        positions.set(router.url, page.scrollTop);
        leftPath = router.url.split('?')[0];
        goesBack = event.navigationTrigger === 'popstate';
      } else if (event instanceof NavigationEnd) {
        if (event.urlAfterRedirects.split('?')[0] !== leftPath) {
          const top = goesBack ? positions.get(event.urlAfterRedirects) : 0;
          // The page has to be there before it can be scrolled.
          afterNextRender(() => (page.scrollTop = top ?? 0), { injector });
        }
      }
    });
  }

  get globalBannerMessage() {
    return this.globalBannerService.message;
  }

  get globalBannerVariant() {
    return this.globalBannerService.variant;
  }
}
