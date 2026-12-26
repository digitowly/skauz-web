import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { AnimalSearchService } from '../../../services/animal-search/animal-search.service';
import { GuideSearchService } from './guide-search.service';

describe('GuideSearchService', () => {
  it('leaves the search of the map alone', () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    TestBed.inject(GuideSearchService).searchAnimals('owl');

    expect(TestBed.inject(GuideSearchService).query()).toBe('owl');
    expect(TestBed.inject(AnimalSearchService).query()).toBe('');
  });
});
