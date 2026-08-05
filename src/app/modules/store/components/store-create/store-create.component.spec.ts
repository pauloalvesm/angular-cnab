/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { StoreCreateComponent } from './store-create.component';
import { StoreService } from '../../services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';

describe('StoreCreateComponent', () => {
  let component: StoreCreateComponent;
  let fixture: ComponentFixture<StoreCreateComponent>;

  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  beforeEach(async () => {
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['addStore']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanForm']);

    await TestBed.configureTestingModule({
      declarations: [StoreCreateComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StoreCreateComponent);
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

      nameControl.setValue('Central Store');
      expect(nameControl.valid).toBeTrue();
    });

    it('should validate "ownerName" field as required and min length of 3 characters', () => {
      const ownerControl = component.storeForm.controls['ownerName'];

      ownerControl.setValue('');
      expect(ownerControl.hasError('required')).toBeTrue();

      ownerControl.setValue('ab');
      expect(ownerControl.hasError('minlength')).toBeTrue();

      ownerControl.setValue('John Doe');
      expect(ownerControl.valid).toBeTrue();
    });
  });

  describe('saveStore', () => {
    it('should not call storeService.addStore if the form is invalid', () => {
      component.storeForm.controls['name'].setValue('');
      component.storeForm.controls['ownerName'].setValue('');

      component.saveStore();

      expect(storeServiceSpy.addStore).not.toHaveBeenCalled();
      expect(component.isSaving).toBeFalse();
    });

    it('should create store successfully, emit event, and show alert', () => {
      const mockStore: any = { id: 1, name: 'Sample Store', ownerName: 'John Doe', transactions: [] };
      storeServiceSpy.addStore.and.returnValue(of(mockStore));
      spyOn(component, 'closeModal');
      spyOn(component, 'onClear').and.callThrough();
      spyOn(component.storeCreated, 'emit');

      component.storeForm.setValue({
        name: 'Sample Store',
        ownerName: 'John Doe',
      });

      component.saveStore();

      expect(component.isSaving).toBeFalse();
      expect(storeServiceSpy.addStore).toHaveBeenCalledWith({
        name: 'Sample Store',
        ownerName: 'John Doe',
      });
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.onClear).toHaveBeenCalled();
      expect(utilitySpy.cleanForm).toHaveBeenCalledWith(component.storeForm);
      expect(component.storeCreated.emit).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'Store created successfully!');
    });

    it('should handle error when store creation fails', () => {
      const mockError = new Error('API Error');
      storeServiceSpy.addStore.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.storeForm.setValue({
        name: 'Sample Store',
        ownerName: 'John Doe',
      });

      component.saveStore();

      expect(component.isSaving).toBeFalse();
      expect(storeServiceSpy.addStore).toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith('Error creating store:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to create store. Please check the data.'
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
    it('should hide modal when the element exists in DOM', () => {
      const dummyModal = document.createElement('div');
      dummyModal.id = 'storeCreateModal';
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

    it('should not throw error if modal element does not exist in DOM', () => {
      const modalElement = document.getElementById('storeCreateModal');
      if (modalElement) {
        modalElement.remove();
      }

      expect(() => component.closeModal()).not.toThrow();
    });
  });
});
