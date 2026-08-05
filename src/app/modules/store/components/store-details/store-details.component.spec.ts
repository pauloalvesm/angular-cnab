/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { StoreDetailsComponent } from './store-details.component';
import { StoreService } from '../../services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Store } from '../../../../core/models/interfaces/store.model';

describe('StoreDetailsComponent', () => {
  let component: StoreDetailsComponent;
  let fixture: ComponentFixture<StoreDetailsComponent>;

  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;

  const mockStore: Store = {
    id: '123',
    name: 'Test Store Details',
    ownerName: 'Jane Doe',
    transactions: [],
  };

  beforeEach(async () => {
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['getStoreById']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);

    await TestBed.configureTestingModule({
      declarations: [StoreDetailsComponent],
      providers: [
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StoreDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('setStoreId', () => {
    it('should fetch store details successfully and update component state', () => {
      storeServiceSpy.getStoreById.and.returnValue(of(mockStore));

      component.setStoreId('123');

      expect(storeServiceSpy.getStoreById).toHaveBeenCalledWith('123');
      expect(component.store).toEqual(mockStore);
      expect(component.isLoading).toBeFalse();
    });

    it('should handle error when fetching store details fails', () => {
      const mockError = new Error('Fetch Error');
      storeServiceSpy.getStoreById.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.setStoreId('123');

      expect(storeServiceSpy.getStoreById).toHaveBeenCalledWith('123');
      expect(component.isLoading).toBeFalse();
      expect(console.error).toHaveBeenCalledWith('Error fetching store details:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to load store details. Please try again later.'
      );
    });
  });
});
