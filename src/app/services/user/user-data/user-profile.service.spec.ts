import { describe, beforeEach, it, expect, vi } from 'vitest';
import { UserProfileService } from './user-profile.service';
import { TestBed } from '@angular/core/testing';
import { SpeciesLookupService } from '../../species-lookup/species-lookup.service';
import { UserResponse } from './user-data.model';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

const mockUserResponse: UserResponse = {
  id: 'mock-user-id',
  email: 'mockuser@mail.com',
  nickname: 'mock',
  image: '',
  role: 'novice',
  account_tier: 'free',
};
const profileUrl = 'http://localhost:8080/users/me/profile';

describe('UserDataService', () => {
  let service: UserProfileService;

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideZonelessChangeDetection(),
      ],
    });
    service = TestBed.inject(UserProfileService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('forgets the animals somebody saw when they sign out', async () => {
    const forget = vi
      .spyOn(TestBed.inject(SpeciesLookupService), 'forget')
      .mockReturnValue();
    vi.mocked(fetch).mockResolvedValue({ ok: true } as Response);

    await service.logout();

    expect(forget).toHaveBeenCalledOnce();
  });

  it('should load user data on initialization', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);

    TestBed.tick();
    httpTesting
      .expectOne({ method: 'GET', url: profileUrl })
      .flush(mockUserResponse);
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(service.profileResource.value()).toEqual(mockUserResponse);
    expect(service.profileResource.isLoading()).toBe(false);
  });

  it('should return null when profile loading is unauthorized', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);

    TestBed.tick();
    httpTesting
      .expectOne({ method: 'GET', url: profileUrl })
      .flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(service.profileResource.value()).toBe(null);
  });

  it('should preserve the error state when profile loading fails', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);

    TestBed.tick();
    httpTesting
      .expectOne({ method: 'GET', url: profileUrl })
      .flush('Error', { status: 500, statusText: 'Server Error' });
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();

    expect(service.profileResource.error()).toBeTruthy();
  });

  it('should logout the user', async () => {
    const reload = vi.spyOn(service.profileResource, 'reload');
    (fetch as any).mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as Response);

    await service.logout();

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/logout'),
      expect.any(Object),
    );
    expect(reload).toHaveBeenCalledOnce();
  });

  it('should delete the account and reload the profile', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const reload = vi.spyOn(service.profileResource, 'reload');

    const deletion = service.deleteAccount();
    const request = httpTesting.expectOne('http://localhost:8080/users/me');
    expect(request.request.method).toBe('DELETE');
    expect(request.request.withCredentials).toBe(true);
    request.flush(null, { status: 204, statusText: 'No Content' });
    await deletion;

    expect(reload).toHaveBeenCalledOnce();
  });

  it('should keep the profile when deleting the account fails', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const reload = vi.spyOn(service.profileResource, 'reload');

    const deletion = service.deleteAccount();
    httpTesting
      .expectOne('http://localhost:8080/users/me')
      .flush(null, { status: 500, statusText: 'Server Error' });

    await expect(deletion).rejects.toBeTruthy();
    expect(reload).not.toHaveBeenCalled();
  });

  it('should reload the user profile when logout returns unauthorized', async () => {
    const reload = vi.spyOn(service.profileResource, 'reload');
    (fetch as any).mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({}),
    } as Response);

    await service.logout();

    expect(reload).toHaveBeenCalledOnce();
  });

  it('should not reload the user profile when logout fails', async () => {
    const reload = vi.spyOn(service.profileResource, 'reload');
    (fetch as any).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({}),
    } as Response);

    await expect(service.logout()).rejects.toThrow('Logout failed');

    expect(reload).not.toHaveBeenCalled();
  });
});
