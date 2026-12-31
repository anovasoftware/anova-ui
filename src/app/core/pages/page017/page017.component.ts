import {Component, Input} from '@angular/core';
import {GridManagerComponent} from '../../components/grid-manager/grid-manager.component';
import {GridConstants} from '../../../../constants/grid_constants';
import {DatePipe, NgForOf, NgIf, UpperCasePipe} from '@angular/common';
import {PageBaseComponent} from '../page-base/page-base.component';
import {MatButton} from '@angular/material/button';
import {FormConstants} from '../../../../constants/form_constants';
import {Client} from '../../../models/client';
import {TypeConstants} from '../../../../constants/type_constants';
import {MatStep, MatStepper, MatStepperNext, MatStepperPrevious} from '@angular/material/stepper';
import {Event} from '../../../models/event.model';
import {FormService} from '../../../services/form.service';
import {NavigationService} from '../../../services/navigation.service';
import {MenuConstants} from '../../../../constants/menu_constants';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Form, FormField} from '../../../models/form';
import {EventConstants} from '../../../../constants/event_constants';
import {FormArray, FormBuilder, FormGroup} from '@angular/forms';
import {WidgetAutocompleteComponent} from '../../widgets/widget-autocomplete/widget-autocomplete.component';
import {ReservationRoom} from '../../../models/reservation-room';
import {ReservationRoomService} from '../../../services/res/reservation-room.service';
import {WidgetReservationRoomComponent} from '../../widgets/widget-reservation-room/widget-reservation-room.component';
import {MatIcon} from '@angular/material/icon';
import {WidgetSelect1Component} from '../../widgets/widget-select1/widget-select1.component';
import {
  WidgetReservationRoomGuestComponent
} from '../../widgets/widget-reservation-room-guest/widget-reservation-room-guest.component';
import {CategoryConstants} from '../../../../constants/category_constants';
import {ReservationService} from '../../../services/res/reservation.service';
import {HttpParams} from '@angular/common/http';
import {CurrencyConstants} from '../../../../constants/currency_constants';
import {ReservationPricing} from '../../../models/event-category-price';
import {ReservationPrice} from '../../../models/reservation-price';
import {ReservationPriceService} from '../../../services/res/reservation-price.service';
// import {PricingComponent} from './pricing/pricing.component';
import {CaseUtility} from '../../utilities/case-utilities';
import {ReviewComponent} from './review/review.component';
import {PricingContext, ReviewContext} from './reservation-contexts';
import {ReservationSnake} from '../../../models/reservation.model';
import {MatCard, MatCardContent, MatCardHeader, MatCardTitle} from '@angular/material/card';
import {finalize} from 'rxjs';

@Component({
  selector: 'app-page017',
  imports: [
    NgIf,
    GridManagerComponent,
    MatStepper,
    MatStep,
    MatStepperNext,
    MatButton,
    MatStepperPrevious,
    DatePipe,
    UpperCasePipe,
    WidgetAutocompleteComponent,
    NgForOf,
    WidgetReservationRoomComponent,
    MatIcon,
    WidgetSelect1Component,
    WidgetReservationRoomGuestComponent,
    // PricingComponent,
    ReviewComponent,
    MatCard,
    MatCardHeader,
    MatCardTitle,
    MatCardContent,
  ],
  templateUrl: './page017.component.html',
  styleUrl: './page017.component.scss'
})
export class Page017Component extends PageBaseComponent {
  @Input() recordId: string = 'new';
  @Input() formAction = 'create';
  @Input() formParams?: any;

  protected readonly GridConstants = GridConstants;
  protected readonly FormConstants = FormConstants;
  protected readonly TypeConstants = TypeConstants;


  protected override tabIndexKey = 'tab-page017';
  record: Client | null = null;
  selectedEvent: Event | null = null;
  formId = FormConstants.RESERVATION;
  form?: Form;
  reservationRooms: ReservationRoom[] = [];
  reservationPrices: ReservationPrice[] = [];
  reservationPricing: ReservationPricing | null = null;

  header: string = '';
  message: string = '';
  formGroup: FormGroup;
  categoryField!: FormField;
  submitting = false;
  error: string | null = null;

  pricingContext: PricingContext = {
    reservationRooms: [],
    reservationPrices: [],
    reservationPricing: null,
    lookups: {}
  };

  reviewContext: ReviewContext = {
    reservation: {} as ReservationSnake,
    event: null,
    pricingContext: this.pricingContext
  };

  constructor(
    // private api: ApiService,
    // private formDialogService: FormDialogService,
    private formService: FormService,
    private navigationService: NavigationService,
    private snackBar: MatSnackBar,
    private fb: FormBuilder,
    private reservationRoomService: ReservationRoomService,
    private reservationService: ReservationService,
    private reservationPriceService: ReservationPriceService
  ) {
    super();
    this.formGroup = this.fb.group({});
  }

  override ngOnInit(): void {
    super.ngOnInit();

    this.loadReservation();
  }

  protected override onParamsLoaded(): void {
  }

  private buildFormGroup(): void {
    if (this.form?.formFields) {
      for (const control of this.form.formFields) {
        const fc = this.fb.nonNullable.control(
          {
            value: control.value ?? '',
            disabled: control.readonly,
          },
          {
            updateOn: 'change',
          });

        this.formGroup.addControl(control.name, fc);
      }
    }
  }

  loadReservation(): void {
    this.componentLoaded = false;

    // for testing:

    this.formService.loadForm(this.formId, this.formAction, this.recordId, this.formParams).subscribe({
      next: response => {
        if (!response.success) {
          console.error('loadReservationForm failed:', response.message, response.errors);
          return;
        }

        this.form = response.data?.form;
        this.buildFormGroup();

        if (this.form) {
          const reservationRoomField = this.getFormField('reservation_rooms');
          const reservationPriceField = this.getFormField('reservation_prices');

          this.reservationRooms = reservationRoomField?.collection ?? [];
          this.reservationPrices = reservationPriceField?.collection ?? [];

          this.categoryField = this.getFormField('category_id');

          if (this.reservationRooms.length > 0) {
            this.formGroup.get('room_count')?.setValue(this.reservationRooms.length, {emitEvent: false});
          }

          this.reservationRoomService.syncRooms(
            this.formGroup,
            this.reservationRooms
          );
          this.subscribeToRoomCount();
          this.componentLoaded = true;
        }
      },
      error: err => {
        let message = 'Failed to load form.';

        if (err?.error?.message) {
          message = err.error.message;
        } else if (err.status === 0) {
          message =
            'Network error. Please check your connection.';
        }

        this.message = message;
        this.header = 'Error loading form';
        this.componentLoaded = false;

        this.snackBar.open(message, 'OK', {duration: 7000});

        this.exitPage();
      }
    });
  }

  get reservationRoomForms(): FormGroup[] {
    const rooms = this.formGroup.get('reservation_rooms') as FormArray;

    return rooms.controls as FormGroup[];
  }

  subscribeToRoomCount(): void {
    const roomCountControl = this.formGroup.get('room_count');

    if (roomCountControl) {
      roomCountControl.valueChanges.subscribe(value => {
        this.reservationRoomService.syncRoomCount(
          this.formGroup,
          Number(value || 1)
        );
      });
    }
  }

  getFormField(fieldName: string): any {
    return this.form?.formFields?.find(
      field => field.name === fieldName
    );
  }

  getFormFieldValue(fieldName: string): any {
    return this.form?.formFields?.find(
      field => field.name === fieldName
    )?.value;
  }

  setFormFieldValue(fieldName: string, value: any): void {
    const field = this.form?.formFields?.find(
      field => field.name === fieldName
    );

    if (field) {
      field.value = value;
    }
  }

  getSelectedDisplayValue(fieldName: string): string {
    const field = this.form?.formFields?.find(
      field => field.name === fieldName
    );

    return field?.dataOptions?.find(
      option => option.id === field.value
    )?.displayValue ?? '';
  }

  onEventSelected(event: any): void {
    this.selectedEvent = event.row;
    this.formGroup.get('event_id')?.setValue(event.row.pk);
  }

  private exitPage(): void {
    this.navigationService.navigateToMenuId(MenuConstants.RESERVATION_MANAGEMENT);
  }

//   get eventSelected(): boolean {
//     return this.getFormFieldValue('event_id') !== EventConstants.CRUISE_NOT_SELECTED;
//   }
  get eventSelected(): boolean {
    return this.formGroup.get('event_id')?.value !== EventConstants.CRUISE_NOT_SELECTED;
  }

  get totalGuestCount(): number {
    return this.reservationRoomForms.reduce(
      (total, roomForm) =>
        total
        + Number(roomForm.get('adult_count')?.value ?? 0)
        + Number(roomForm.get('child_count')?.value ?? 0)
        + Number(roomForm.get('infant_count')?.value ?? 0),
      0
    );
  }

  get roomCount(): number {
    return Number(
      this.formGroup.get('room_count')?.value ?? 0
    );
  }


  // get roomNumbers(): number[] {
  //   return Array.from(
  //     {length: this.roomCount},
  //     (_, index) => index + 1
  //   );
  // }

  addRoom() {
    this.reservationRoomService.addRoom(this.formGroup);
  }

  removeRoom(index: number) {
    this.reservationRoomService.removeRoom(this.formGroup, index)
  }

  getCategoryDescription(roomForm: FormGroup): string {
    const categoryId = roomForm.get('category_id')?.value;

    if (!categoryId) {
      return 'Not selected';
    }

    const option = this.categoryField.dataOptions?.find(
      option => option.id === categoryId
    );
    return option?.displayValue ?? categoryId;
  }

  canContinueRoomsAndGuests(): boolean {
    const hasPrimaryContact = !!this.formGroup.get('contact_client_person_id')?.value;
    const hasAdult = this.reservationRoomForms.some(
      room => Number(room.get('adult_count')?.value || 0) > 0
    );

    return hasPrimaryContact && hasAdult;
  }

  canContinueAccommodation(): boolean {
    let valid = this.formGroup.get('contact_client_person_id')?.valid ?? false;

    if (valid) {
      valid = this.reservationRoomForms.every(
        room =>
          !!room.get('category_id')?.value &&
          room.get('category_id')?.value !==
          CategoryConstants.BASE_CATEGORY_GRADE_NOT_SELECTED
      );
    }
    return valid;
  }

  onAccommodationContinue(): void {
    const currencyId: string = this.formGroup.get('currency_id')?.value;
    const rooms = this.formGroup.get('reservation_rooms') as FormArray;

    const params = new HttpParams()
      .set('typeId', TypeConstants.EVENT_CATEGORY_PRICE_STANDARD)
      .set('rateTypeId', TypeConstants.EVENT_CATEGORY_PRICE_RATE_FIT)
      .set('eventId', this.formGroup.get('event_id')?.value)
      .set('currencyId', currencyId);
    // .set('currencyId', CurrencyConstants.EUR)

    const body = {
      reservation_rooms: rooms.controls.map(room => {
        const guests =
          room.get('reservation_room_guests') as FormArray;

        return {
          order_by: room.get('order_by')?.value,
          category_id: room.get('category_id')?.value,
          currency_id: currencyId,
          reservation_room_guests: guests.controls.map(guest => ({
            guest_number: guest.get('guest_number')?.value,
            occupancy_type_id: guest.get('occupancy_type_id')?.value
          }))
        };
      })
    };

    console.log('Pricing Request Body:', JSON.stringify(body, null, 2));
    console.log('Pricing Request Params:', params.toString());
    this.reservationService.calculatePricing(body, params).subscribe({
      next: response => {
        if (!response.success) {
          console.error(
            'calculatePricing failed:',
            response.message,
            response.errors
          );
        } else {
          this.reservationPricing = response.data;
          this.lookups = response.data.lookups ?? {};

          this.reservationPriceService.syncReservationPrices(
            this.formGroup,
            response.data
          );
          this.updatePricingContext();
          this.updateReviewContext();
        }
      },
      error: err => {
        const message = err.error.message;
        this.snackBar.open(message, 'OK', {duration: 7000});
      }
    });
  }


  updatePricingContext(): void {
    this.pricingContext = {
      reservationRooms: CaseUtility.toCamelCase<ReservationRoom[]>(
        this.formGroup.get('reservation_rooms')?.getRawValue() ?? []
      ),
      // reservationPrices: this.reservationPrices,
      reservationPrices: CaseUtility.toCamelCase<ReservationPrice[]>(
        this.formGroup.get('reservation_prices')?.getRawValue() ?? []
      ),
      reservationPricing: this.reservationPricing,
      lookups: this.lookups
    };
  }

  updateReviewContext(): void {
    console.log(this.selectedEvent);
    this.reviewContext = {
      reservation: this.formGroup.getRawValue(),
      event: this.selectedEvent,
      pricingContext: this.pricingContext
    };
  }

  validateReservation(): boolean {
    let valid = true;
    if (this.submitting) {
      // this.error = 'Complete Reservation in progress...';
      valid = false;
    } else if (!this.form || !this.formGroup) {
      this.error = 'Form is not loaded.';
      valid = false;
    } else if (this.formGroup.invalid || !this.eventSelected || !this.canContinueRoomsAndGuests() || !this.canContinueAccommodation()) {
      this.formGroup.markAllAsTouched();
      this.error = 'Please complete all required fields.';
      valid = false;
    }

    return valid;
  }

  completeReservation(): void {
    if (this.validateReservation()) {
      this.error = null;
      this.submitting = true;

      const payload = {
        recordId: this.recordId,
        ...this.formParams,
        ...this.formGroup.getRawValue()
      };

      this.formService.submitForm(
        this.formId,
        this.recordId,
        'save',
        payload
      ).pipe(
        finalize(() => {
          this.submitting = false;
        })
      ).subscribe({
        next: response => {
          if (!response.success) {
            this.error = response.message || 'Reservation failed.';
          } else {
            this.snackBar.open(
              'Reservation successfully created.',
              'Close',
              {duration: 20000}
            );
            this.onReservationCompleted(response);
          }
        },
        error: err => {
          this.error = this.formService.getErrorMessage(err);
          this.snackBar.open(this.error, 'Close', {
            duration: 20000,
            panelClass: ['snackbar-error']
          });
        }
      });
    }
  }

  private onReservationCompleted(response: any): void {
    console.log('Reservation completed:', response.data);

    this.exitPage();
  }

}
