/// <reference types="jasmine" />

import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { StoreDeleteComponent } from './store-delete.component';
import { StoreService } from '../../services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Store } from '../../../../core/models/interfaces/store.model';

describe('StoreDeleteComponent', () => {
  let component: StoreDeleteComponent;
  let fixture: ComponentFixture<StoreDeleteComponent>;

  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;

  const mockStore: Store = {
    id: '123',
    name: 'Test Store',
    ownerName: 'John Owner',
    transactions: [],
  };

  beforeEach(async () => {
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['deleteStore']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);

    await TestBed.configureTestingModule({
      declarations: [StoreDeleteComponent],
      providers: [
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(StoreDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('setStore', () => {
    it('should set the selectedStore property', () => {
      component.setStore(mockStore);
      expect(component.selectedStore).toEqual(mockStore);
    });
  });

  describe('confirmDelete', () => {
    it('should not call storeService.deleteStore if selectedStore is null', () => {
      component.selectedStore = null;

      component.confirmDelete();

      expect(storeServiceSpy.deleteStore).not.toHaveBeenCalled();
      expect(component.isDeleting).toBeFalse();
    });

    it('should not call storeService.deleteStore if selectedStore.id is missing', () => {
      component.selectedStore = { name: 'No ID Store' } as any;

      component.confirmDelete();

      expect(storeServiceSpy.deleteStore).not.toHaveBeenCalled();
      expect(component.isDeleting).toBeFalse();
    });

    it('should delete store successfully, emit event, close modal, and show success alert', () => {
      storeServiceSpy.deleteStore.and.returnValue(of(void 0));
      spyOn(component, 'closeModal');
      spyOn(component.storeDeleted, 'emit');

      component.selectedStore = mockStore;

      component.confirmDelete();

      expect(component.isDeleting).toBeFalse();
      expect(storeServiceSpy.deleteStore).toHaveBeenCalledWith('123');
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.storeDeleted.emit).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'Store deleted successfully!');
    });

    it('should handle error on delete failure, close modal, and show danger alert', () => {
      const mockError = new Error('Unauthorized');
      storeServiceSpy.deleteStore.and.returnValue(throwError(() => mockError));
      spyOn(component, 'closeModal');
      spyOn(console, 'error');

      component.selectedStore = mockStore;

      component.confirmDelete();

      expect(component.isDeleting).toBeFalse();
      expect(storeServiceSpy.deleteStore).toHaveBeenCalledWith('123');
      expect(console.error).toHaveBeenCalledWith('Error deleting store:', mockError);
      expect(component.closeModal).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Stores can only be deleted by the administrator user.'
      );
    });
  });

  describe('closeModal', () => {
    it('should hide modal via bootstrap instance when modal element exists in DOM', () => {
      const dummyModal = document.createElement('div');
      dummyModal.id = 'storeDeleteModal';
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
      const modalElement = document.getElementById('storeDeleteModal');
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
