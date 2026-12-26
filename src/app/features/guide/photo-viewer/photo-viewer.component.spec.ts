import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SpeciesImage } from '../../../services/species-content/species-content.model';
import { PhotoViewerComponent } from './photo-viewer.component';

describe('PhotoViewerComponent', () => {
  const photos = [1, 2, 3].map((id) => ({
    id,
    url: `https://photos.example/${id}.jpg`,
    photographer: `Person ${id}`,
    origin: 'Wikimedia Commons',
  })) as unknown as SpeciesImage[];
  let fixture: ComponentFixture<PhotoViewerComponent>;
  let stage: HTMLElement;

  const caption = () =>
    fixture.nativeElement.querySelector('.caption').textContent;
  const swipeTo = async (left: number) => {
    stage.scrollLeft = left;
    stage.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(PhotoViewerComponent);
    fixture.componentRef.setInput('title', 'Tawny owl');
    fixture.componentRef.setInput('photos', photos);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('dialog').showModal = vi.fn();
    stage = fixture.nativeElement.querySelector('.stage');
    Object.defineProperty(stage, 'clientWidth', { value: 400 });
    stage.scrollTo = vi.fn();
    fixture.componentInstance.open(0);
    await fixture.whenStable();
  });

  it('credits the photo that fills most of the stage', async () => {
    expect(caption()).toContain('Photo 1 of 3');
    expect(caption()).toContain('Person 1');

    await swipeTo(180);
    expect(caption()).toContain('Person 1');

    await swipeTo(220);
    expect(caption()).toContain('Photo 2 of 3');
    expect(caption()).toContain('Person 2');
  });

  it('stays on the last photo when it is pulled further', async () => {
    await swipeTo(1300);
    expect(caption()).toContain('Photo 3 of 3');
  });

  it('jumps to a photo of the film', async () => {
    fixture.nativeElement.querySelectorAll('.film button')[2].click();
    await fixture.whenStable();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(caption()).toContain('Person 3');
    expect(stage.scrollTo).toHaveBeenLastCalledWith({
      left: 800,
      behavior: 'instant',
    });
  });

  it('names photos without a description after the animal', () => {
    expect(stage.querySelector('img')?.alt).toBe('Tawny owl');
  });
});
