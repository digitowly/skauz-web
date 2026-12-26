import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimalPictureComponent } from './animal-picture.component';

describe('AnimalPictureComponent', () => {
  const owl = {
    id: 1,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonKey: '2497513',
    thumbnail: 'owl.jpg',
    group: 'owls',
  };
  let fixture: ComponentFixture<AnimalPictureComponent>;
  const photo = () => fixture.nativeElement.querySelector('img');
  const emblem = () => fixture.nativeElement.querySelector('app-illustration');

  function fail() {
    photo().dispatchEvent(new Event('error'));
    fixture.detectChanges();
  }

  function wait() {
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
  }

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(AnimalPictureComponent);
    fixture.componentRef.setInput('animal', owl);
    fixture.detectChanges();
  });
  afterEach(() => vi.useRealTimers());

  it('asks again later for a photo that was turned down', () => {
    expect(emblem()).toBeNull();
    fail();
    expect(photo()).toBeNull();
    expect(emblem()).not.toBeNull();
    wait();
    expect(photo()).not.toBeNull();
  });

  it('gives up after three tries', () => {
    fail();
    wait();
    fail();
    wait();
    fail();
    wait();
    expect(photo()).toBeNull();
  });

  it('forgets a photo that is no longer needed', () => {
    fail();
    fixture.componentRef.setInput('animal', { ...owl, thumbnail: '' });
    wait();
    expect(photo()).toBeNull();
  });
});
