import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { AnimalRowComponent } from './animal-row.component';

describe('AnimalRowComponent', () => {
  const owl = {
    id: 1,
    name: 'Tawny owl',
    binomial_name: 'Strix aluco',
    taxonKey: '2497513',
    thumbnail: 'owl.jpg',
    group: 'owls',
  };

  async function render(animal: typeof owl) {
    const fixture = TestBed.createComponent(AnimalRowComponent);
    fixture.componentRef.setInput('animal', animal);
    await fixture.whenStable();
    return { fixture, row: fixture.nativeElement as HTMLElement };
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
  });

  it('shows the animal with its group and leads to its page', async () => {
    const { row } = await render(owl);
    expect(row.textContent).toContain('Tawny owl');
    expect(row.querySelector('.group')?.textContent).toBe('Owls & night birds');
    expect(row.querySelector('a')?.getAttribute('href')).toBe(
      '/discover/animal/strix-aluco',
    );
  });

  it('shows the emblem of the group without a photo that works', async () => {
    const { fixture, row } = await render(owl);
    expect(row.querySelector('app-illustration')).toBeNull();

    row.querySelector('img')?.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(row.querySelector('img')).toBeNull();
    expect(row.querySelector('app-illustration')).not.toBeNull();
  });

  it('leaves the group out when there is none', async () => {
    const { row } = await render({ ...owl, group: '', thumbnail: '' });
    expect(row.querySelector('.group')).toBeNull();
    expect(row.querySelector('app-illustration')).not.toBeNull();
  });
});
