import {Injectable} from '@angular/core';
import {ApiService} from './api.service';
import {Observable} from 'rxjs';
import {Form, FormField} from '../models/form';
import {ApiResponse, FormResponse} from '../models/api-response';

@Injectable({
  providedIn: 'root'
})
export class FormService {
  private baseUrl = 'form/';

  constructor(private api: ApiService) {
  }

  loadForm(formId: string, recordId: string, action: string, params: any): Observable<FormResponse> {
    const url = this.getUrl(formId, action, recordId, params);
    return this.api.get<FormResponse>(url);
  }

  submitForm(formId: string, recordId: string, action: string, formData: any): Observable<any> {
    const url = this.getUrl(formId, recordId, action, formData);

    let result = null;
    if (recordId === 'new') {
      result = this.api.post(url, formData);
    } else {
      result = this.api.patch(url, formData);
    }
    return result;
  }

  getUrl(formId: string, recordId?: string | null, action?: string | null, params?: any): string {

    const searchParams = new URLSearchParams();
    // let url = `${this.baseUrl}${formId}`;

    if (recordId) {
      searchParams.set('recordId', recordId);
    }

    if (action) {
      searchParams.set('action', action);
    }
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          searchParams.set(key, String(value));
        }
      });
    }
    return `${this.baseUrl}${formId}?${searchParams.toString()}`;
  }

  createFormField(
    name: string,
    label: string,
    overrides: Partial<FormField> = {}
  ): FormField {
    return {
      formFieldId: '',
      typeId: '',
      controlType: 'text',
      label,
      name,
      placeholder: '',
      type: {} as any,
      value: null,
      readonly: false,
      customFlag: '',
      rows: 0,
      minLength: 0,
      maxLength: 0,
      dataSourceAllowCreateFlag: 'N',
      dataSourceFormId: '',
      dataOptions: [],
      dataOptionsSelected: [],
      collection: [],
      data1pFlag: 'N',
      ...overrides
    };
  }

  public getErrorMessage(err: any): string {
    if (err?.error?.message) {
      return err.error.message;
    }

    if (err?.status === 0) {
      return 'Network error. Please check your connection.';
    }

    return 'Failed to submit form.';
  }

}


