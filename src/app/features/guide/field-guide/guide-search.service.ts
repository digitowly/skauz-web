import { Injectable } from '@angular/core';
import { AnimalSearchService } from '../../../services/animal-search/animal-search.service';

/**
 * The search of the field guide, apart from the one on the map. It outlives the page, so the results and the
 * place in them are still there on the way back from an animal.
 */
@Injectable({ providedIn: 'root' })
export class GuideSearchService extends AnimalSearchService {}
