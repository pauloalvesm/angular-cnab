/// <reference types="jasmine" />

import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { StoreUpdateComponent } from './store-update.component';
import { StoreService } from '../../services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';

describe('StoreUpdateComponent', () => {
  let component: StoreUpdateComponent;
  let fixture: ComponentFixture<StoreUpdateComponent>;

  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  beforeEach(async () => {
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['updateStore']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanForm']);

    await TestBed.configureTestingModule({
      declarations: [StoreUpdateComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StoreUpdateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('Form and Validations', () => {
    it('should initialize the form as invalid', () => {
      expect(component.storeForm.valid).toBeFalse();
    });

    it('should validate "name" field as required and min length of 3 characters', () => {
      const nameControl = component.storeForm.controls['name'];

      nameControl.setValue('');
      expect(nameControl.hasError('required')).toBeTrue();

      nameControl.setValue('ab');
      expect(nameControl.hasError('minlength')).toBeTrue();

      nameControl.setValue('Updated Store');
      expect(nameControl.valid).toBeTrue();
    });

    it('should validate "ownerName" field as required and min length of 3 characters', () => {
      const ownerControl = component.storeForm.controls['ownerName'];

      ownerControl.setValue('');
      expect(ownerControl.hasError('required')).toBeTrue();

      ownerControl.setValue('ab');
      expect(ownerControl.hasError('minlength')).toBeTrue();

      ownerControl.setValue('Jane Doe');
      expect(ownerControl.valid).toBeTrue();
    });
  });

  describe('setStore', () => {
    it('should set currentStoreId from store.id and patch form values', () => {
      const dummyStore = { id: '123', name: 'Store One', ownerName: 'Owner One' };

      component.setStore(dummyStore);

      expect(component.currentStoreId).toBe('123');
      expect(component.storeForm.value).toEqual({
        name: 'Store One',
        ownerName: 'Owner One',
      });
    });

    it('should set currentStoreId from store.storeId if store.id is undefined', () => {
      const dummyStore = { storeId: '456', name: 'Store Two', ownerName: 'Owner Two' };

      component.setStore(dummyStore);

      expect(component.currentStoreId).toBe('456');
      expect(component.storeForm.value).toEqual({
        name: 'Store Two',
        ownerName: 'Owner Two',
      });
    });
  });

  describe('updateStore', () => {
    it('should not call storeService.updateStore if form is invalid', () => {
      component.currentStoreId = '123';
      component.storeForm.controls['name'].setValue('');
      component.storeForm.controls['ownerName'].setValue('');

      component.updateStore();

      expect(storeServiceSpy.updateStore).not.toHaveBeenCalled();
      expect(component.isSaving).toBeFalse();
    });

    it('should not call storeService.updateStore if currentStoreId is null', () => {
      component.currentStoreId = null;
      component.storeForm.setValue({
        name: 'Valid Name',
        ownerName: 'Valid Owner',
      });

      component.updateStore();

      expect(storeServiceSpy.updateStore).not.toHaveBeenCalled();
      expect(component.isSaving).toBeFalse();
    });

    it('should update store successfully, emit event, close modal and show alert', () => {
      const mockResponse: any = { id: '123', name: 'Valid Name', ownerName: 'Valid Owner' };
      storeServiceSpy.updateStore.and.returnValue(of(mockResponse));
      spyOn(component, 'closeModal');
      spyOn(component.storeUpdated, 'emit');

      component.currentStoreId = '123';
      component.storeForm.setValue({
        name: 'Valid Name',
        ownerName: 'Valid Owner',
      });

      component.updateStore();

      expect(component.isSaving).toBeFalse();
      expect(storeServiceSpy.updateStore).toHaveBeenCalledWith('123', {
        id: '123',
        name: 'Valid Name',
        ownerName: 'Valid Owner',
      });
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.storeUpdated.emit).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'Store updated successfully!');
    });

    it('should handle error when store update fails', () => {
      const mockError = new Error('Update Error');
      storeServiceSpy.updateStore.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.currentStoreId = '123';
      component.storeForm.setValue({
        name: 'Valid Name',
        ownerName: 'Valid Owner',
      });

      component.updateStore();

      expect(component.isSaving).toBeFalse();
      expect(storeServiceSpy.updateStore).toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('Error updating store:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to update store. Please check the data.'
      );
    });
  });

  describe('onClear', () => {
    it('should call utility.cleanForm with the component form', () => {
      component.onClear();
      expect(utilitySpy.cleanForm).toHaveBeenCalledWith(component.storeForm);
    });
  });

  describe('closeModal', () => {
    it('should hide modal via bootstrap instance when modal element exists in DOM', () => {
      const dummyModal = document.createElement('div');
      dummyModal.id = 'storeUpdateModal';
      document.body.appendChild(dummyModal);

      const hideSpy = jasmine.createSpy('hide');
      (window as any).bootstrap = {
        Modal: {
          getOrCreateInstance: () => ({ hide: hideSpy }),
        },
      };

      component.closeModal();

      expect(hideSpy).toHaveBeenCalled();

      document.body.removeChild(dummyModal);
    });

    it('should trigger closeBtn click when modal element does not exist in DOM', () => {
      const modalElement = document.getElementById('storeUpdateModal');
      if (modalElement) {
        modalElement.remove();
      }

      const buttonElement = document.createElement('button');
      spyOn(buttonElement, 'click');
      component.closeBtn = new ElementRef(buttonElement);

      component.closeModal();

      expect(buttonElement.click).toHaveBeenCalled();
    });
  });
});
