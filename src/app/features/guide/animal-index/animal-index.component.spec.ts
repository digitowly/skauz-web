import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AnimalIndexComponent } from './animal-index.component';

describe('AnimalIndexComponent', () => {
  const animal = (id: number, name: string, letter: string) => ({
    id,
    name,
    letter,
    binomial_name: name,
    taxonKey: `${id}`,
    thumbnail: '',
  });
  let fixture: ComponentFixture<AnimalIndexComponent>;
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    });
    fixture = TestBed.createComponent(AnimalIndexComponent);
    fixture.componentRef.setInput('kind', 'mammals');
    fixture.componentRef.setInput('animals', [
      animal(1, 'Ägyptischer Igel', 'A'),
      animal(2, 'Alpensteinbock', 'A'),
      animal(3, 'Biber', 'B'),
      animal(4, '‡', ''),
    ]);
    page = fixture.nativeElement;
    document.body.append(page);
    await fixture.whenStable();
  });

  const section = (letter: string) =>
    page.querySelector<HTMLElement>(`section[data-letter="${letter}"]`)!;

  it('puts the animals under their letters', () => {
    expect(section('A').querySelectorAll('animal-row')).toHaveLength(2);
    expect(section('B').querySelectorAll('animal-row')).toHaveLength(1);
    expect(section('#').querySelectorAll('animal-row')).toHaveLength(1);
    const letters = [...page.querySelectorAll('nav button')].map((button) =>
      button.textContent?.trim(),
    );
    expect(letters).toEqual(['A', 'B', '#']);
  });

  it('jumps to a letter, also while sliding along them', () => {
    const jump = (section('B').scrollIntoView = vi.fn());
    const button = page.querySelector<HTMLElement>('[data-jump="B"]')!;
    button.click();
    expect(jump).toHaveBeenCalledTimes(1);

    document.elementFromPoint = () => button;
    const nav = page.querySelector('nav')!;
    nav.dispatchEvent(new MouseEvent('pointermove', { buttons: 0 }));
    expect(jump).toHaveBeenCalledTimes(1);
    nav.dispatchEvent(new MouseEvent('pointermove', { buttons: 1 }));
    expect(jump).toHaveBeenCalledTimes(2);

    document.elementFromPoint = () => null;
    nav.dispatchEvent(new MouseEvent('pointermove', { buttons: 1 }));
    expect(jump).toHaveBeenCalledTimes(2);
  });
});
