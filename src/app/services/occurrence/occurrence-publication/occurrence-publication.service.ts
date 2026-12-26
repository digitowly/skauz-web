import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Occurrence } from '../occurrence.model';
import { canShare } from '../sighting-state';

type PublicationAction = 'publish' | 'unpublish';

interface PublicationRequest {
  occurrenceId: string;
  action: PublicationAction;
}

@Injectable({ providedIn: 'root' })
export class OccurrencePublicationService {
  private readonly http = inject(HttpClient);
  private readonly activeRequest = signal<PublicationRequest | undefined>(
    undefined,
  );
  private readonly failedRequest = signal<PublicationRequest | undefined>(
    undefined,
  );

  readonly isLoading = computed(() => this.activeRequest() !== undefined);

  async publish(
    occurrence: Pick<
      Occurrence,
      'id' | 'status' | 'submitted_name' | 'is_visible'
    >,
  ): Promise<boolean> {
    if (!canShare(occurrence)) return false;

    return this.updateVisibility(occurrence.id, 'publish');
  }

  async unpublish(
    occurrence: Pick<Occurrence, 'id' | 'is_visible'>,
  ): Promise<boolean> {
    if (!occurrence.is_visible) return false;

    return this.updateVisibility(occurrence.id, 'unpublish');
  }

  isPublishing(occurrenceId: string): boolean {
    return this.matchesRequest(this.activeRequest(), occurrenceId, 'publish');
  }

  isUnpublishing(occurrenceId: string): boolean {
    return this.matchesRequest(this.activeRequest(), occurrenceId, 'unpublish');
  }

  hasPublishError(occurrenceId: string): boolean {
    return this.matchesRequest(this.failedRequest(), occurrenceId, 'publish');
  }

  hasUnpublishError(occurrenceId: string): boolean {
    return this.matchesRequest(this.failedRequest(), occurrenceId, 'unpublish');
  }

  private async updateVisibility(
    occurrenceId: string,
    action: PublicationAction,
  ): Promise<boolean> {
    if (this.isLoading()) return false;

    const request = { occurrenceId, action };
    this.failedRequest.set(undefined);
    this.activeRequest.set(request);

    try {
      await firstValueFrom(
        this.http.patch<void>(
          `${environment.apiUrl}/user/occurrences/${occurrenceId}/${action}`,
          {},
          { withCredentials: true },
        ),
      );
      return true;
    } catch {
      this.failedRequest.set(request);
      return false;
    } finally {
      this.activeRequest.set(undefined);
    }
  }

  private matchesRequest(
    request: PublicationRequest | undefined,
    occurrenceId: string,
    action: PublicationAction,
  ): boolean {
    return request?.occurrenceId === occurrenceId && request.action === action;
  }
}
