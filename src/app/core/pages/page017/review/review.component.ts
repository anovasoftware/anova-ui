import {Component, Input, OnChanges, SimpleChanges} from '@angular/core';
import {MatCard, MatCardContent, MatCardHeader, MatCardSubtitle, MatCardTitle} from '@angular/material/card';
import {ReviewContext} from '../reservation-contexts';
import {Event} from '../../../../models/event.model';
import {CurrencyPipe, DatePipe, DecimalPipe, JsonPipe} from '@angular/common';
import {MatDivider} from '@angular/material/list';
import {LookupService} from '../../../../services/lookup.service';
import {Lookups} from '../../../../models/grid';
import {PricingComponent} from '../pricing/pricing.component';
import {MatIcon} from '@angular/material/icon';
import {ReservationPricing} from '../../../../models/event-category-price';

@Component({
  selector: 'app-review',
  standalone: true,
  templateUrl: './review.component.html',
  imports: [
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
    DatePipe,
    MatIcon,
    CurrencyPipe,
    DecimalPipe,
  ],
  styleUrl: './review.component.scss'
})
export class ReviewComponent {
  @Input() reviewContext: ReviewContext | null = null;

  constructor(
    public lookupService: LookupService
  ) {
  }

  get lookups(): Lookups {
    return this.reviewContext!.pricingContext.lookups;
  }
  getTotal(): number {
    if (!this.reservationPricing) {
      return 0;
    }

    return this.reservationPricing.reservationRooms.reduce(
      (total, room) =>
        total +
        room.reservationRoomGuests.reduce(
          (roomTotal, guest) =>
            roomTotal +
            Number(guest.eventCategoryPrice.price),
          0
        ),
      0
    );
  }

  get reservationPricing(): ReservationPricing | null {
    return this.reviewContext?.pricingContext?.reservationPricing ?? null;
  }

  // ngOnChanges(changes: SimpleChanges): void {
  //   if (changes['reviewContext']) {
  //     console.log('Review received:', this.reviewContext);
  //     console.log('Review event:', this.reviewContext?.event);
  //   }
  // }

  // get event(): Event | null {
  //   // console.log(this.reviewContext);
  //   return this.reviewContext?.event ?? null;
  // }
  getLookupDescription(lookupName: string, id: string): string {
    return this.lookupService.getDescription(
      this.lookups,
      lookupName,
      id
    );
  }
  get reservationCurrencyCode() {
    let code = '###';
    const currencyId = this.reviewContext?.reservation.currency_id;

    if (currencyId) {
      code = this.lookupService.getCode(this.lookups, 'clientCurrency', currencyId);
    }
    return code;
  }

}
