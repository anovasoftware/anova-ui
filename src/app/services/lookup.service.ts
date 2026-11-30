import {Lookups} from '../models/grid';
import {Injectable} from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class LookupService {

  private getOption(lookups: Lookups, lookupName: string, id: string) {
    return lookups[lookupName]?.options.find(
      option => option.id === id
    );
  }

  getDescription(lookups: Lookups, lookupName: string, id: string): string {
    return this.getOption(lookups, lookupName, id)?.description ?? id;
  }

  getCode(lookups: Lookups, lookupName: string, id: string): string {
    return this.getOption(lookups, lookupName, id)?.code ?? id;
  }
}
