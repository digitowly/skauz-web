import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Occurrence, UserOccurrenceRequest } from './occurrence.model';

@Injectable({ providedIn: 'root' })
export class OccurrenceService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.scoutUrl}/user/occurrence`;

  readonly submissionState = signal<SubmissionState>(SubmissionState.INITIAL);

  private readonly httpOptions = {
    headers: { 'Content-Type': 'application/json' },
    withCredentials: true,
  };

  submit(payload: UserOccurrenceRequest): Observable<void> {
    this.submissionState.set(SubmissionState.LOADING);
    return this.http.post<void>(this.apiUrl, payload, this.httpOptions).pipe(
      tap({
        next: () => this.submissionState.set(SubmissionState.SUCCESS),
        error: () => this.submissionState.set(SubmissionState.ERROR),
      }),
    );
  }

  /** Sends only the fields in `changes`; a null clears an optional field. */
  update(id: string, changes: Record<string, unknown>): Observable<Occurrence> {
    return this.http.patch<Occurrence>(
      `${this.apiUrl}/${id}`,
      changes,
      this.httpOptions,
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, {
      withCredentials: true,
    });
  }

  reset() {
    this.submissionState.set(SubmissionState.INITIAL);
  }
}

export enum SubmissionState {
  INITIAL = 'INITIAL',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}
