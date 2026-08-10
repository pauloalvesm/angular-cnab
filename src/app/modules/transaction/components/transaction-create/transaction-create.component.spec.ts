/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { TransactionCreateComponent } from './transaction-create.component';
import { TransactionService } from '../../services/transaction/transaction.service';
import { StoreService } from '../../../store/services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';
import { Store } from '../../../../core/models/interfaces/store.model';

describe('TransactionCreateComponent', () => {
  let component: TransactionCreateComponent;
  let fixture: ComponentFixture<TransactionCreateComponent>;

  let transactionServiceSpy: jasmine.SpyObj<TransactionService>;
  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  const mockStores: Store[] = [
    { id: '1', name: 'Zeta Store', ownerName: 'Alice', transactions: [] },
    { id: '2', name: 'Alpha Store', ownerName: 'Bob', transactions: [] },
  ];

  beforeEach(async () => {
    transactionServiceSpy = jasmine.createSpyObj('TransactionService', ['addTransaction']);
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['getAllStores']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanForm']);

    storeServiceSpy.getAllStores.and.returnValue(of(mockStores));

    await TestBed.configureTestingModule({
      declarations: [TransactionCreateComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: TransactionService, useValue: transactionServiceSpy },
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionCreateComponent);
    component = fixture.componentInstance;
  });

  it('should create the component and load stores sorted on init', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(storeServiceSpy.getAllStores).toHaveBeenCalled();
    expect(component.stores.length).toBe(2);
    expect(component.stores[0].name).toBe('Alpha Store');
    expect(component.stores[1].name).toBe('Zeta Store');
  });

  describe('Form Validations', () => {
    it('should initialize the form as invalid', () => {
      expect(component.transactionForm.valid).toBeFalse();
    });

    it('should validate required fields', () => {
      const form = component.transactionForm;
      expect(form.controls['type'].hasError('required')).toBeTrue();
      expect(form.controls['amount'].hasError('required')).toBeTrue();
      expect(form.controls['cpf'].hasError('required')).toBeTrue();
      expect(form.controls['cardNumber'].hasError('required')).toBeTrue();
      expect(form.controls['occurrenceDate'].hasError('required')).toBeTrue();
      expect(form.controls['storeId'].hasError('required')).toBeTrue();
    });

    it('should validate amount min value (0.01)', () => {
      const amountControl = component.transactionForm.controls['amount'];

      amountControl.setValue(0);
      expect(amountControl.hasError('min')).toBeTrue();

      amountControl.setValue(0.01);
      expect(amountControl.valid).toBeTrue();
    });
  });

  describe('loadStores', () => {
    it('should handle error when loading stores fails', () => {
      const mockError = new Error('Store Load Error');
      storeServiceSpy.getAllStores.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.loadStores();

      expect(console.error).toHaveBeenCalledWith('Error loading stores for modal:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to load stores for transaction.'
      );
    });
  });

  describe('onSubmit', () => {
    it('should not call transactionService.addTransaction if form is invalid', () => {
      component.onSubmit();
      expect(transactionServiceSpy.addTransaction).not.toHaveBeenCalled();
      expect(component.isLoading).toBeFalse();
    });

    it('should format payload and add transaction successfully with matching store data', () => {
      component.stores = [
        { id: '2', name: 'Alpha Store', ownerName: 'Bob', transactions: [] },
      ];
      transactionServiceSpy.addTransaction.and.returnValue(of(void 0 as any));
      spyOn(component, 'closeModal');
      spyOn(component, 'onClear');
      spyOn(component.transactionCreated, 'emit');

      component.transactionForm.setValue({
        type: '1',
        amount: '150.50',
        cpf: '123.456.789-00',
        cardNumber: '1234****5678',
        occurrenceDate: '2026-03-01',
        storeId: '2',
      });

      component.onSubmit();

      expect(transactionServiceSpy.addTransaction).toHaveBeenCalledWith(
        jasmine.objectContaining({
          type: 1,
          occurrenceDate: '2026-03-01',
          amount: 150.5,
          cpf: '12345678900',
          cardNumber: '1234****5678',
          storeId: '2',
          storeName: 'Alpha Store',
          storeOwnerName: 'Bob',
        })
      );
      expect(component.isLoading).toBeFalse();
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.transactionCreated.emit).toHaveBeenCalled();
      expect(component.onClear).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'Transaction created successfully!');
    });

    it('should use empty strings for storeName and storeOwnerName if store is not found in list', () => {
      component.stores = [];
      transactionServiceSpy.addTransaction.and.returnValue(of(void 0 as any));

      component.transactionForm.setValue({
        type: '2',
        amount: '100',
        cpf: '11122233344',
        cardNumber: '4321****8765',
        occurrenceDate: '2026-03-02',
        storeId: '999',
      });

      component.onSubmit();

      expect(transactionServiceSpy.addTransaction).toHaveBeenCalledWith(
        jasmine.objectContaining({
          storeId: '999',
          storeName: '',
          storeOwnerName: '',
        })
      );
    });

    it('should handle error when transaction creation fails', () => {
      const mockError = { error: 'Failed payload error' };
      transactionServiceSpy.addTransaction.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.transactionForm.setValue({
        type: '1',
        amount: '50',
        cpf: '00011122233',
        cardNumber: '1111****2222',
        occurrenceDate: '2026-03-01',
        storeId: '1',
      });

      component.onSubmit();

      expect(component.isLoading).toBeFalse();
      expect(console.error).toHaveBeenCalledWith('Final attempt failed:', 'Failed payload error');
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to save transaction. Please check the data.'
      );
    });
  });

  describe('onClear', () => {
    it('should call utility.cleanForm with transactionForm', () => {
      component.onClear();
      expect(utilitySpy.cleanForm).toHaveBeenCalledWith(component.transactionForm);
    });
  });

  describe('closeModal', () => {
    it('should hide modal via bootstrap instance when modal element exists', () => {
      const dummyModal = document.createElement('div');
      dummyModal.id = 'transactionCreateModal';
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

    it('should do nothing if modal element does not exist in DOM', () => {
      const modalElement = document.getElementById('transactionCreateModal');
      if (modalElement) {
        modalElement.remove();
      }

      expect(() => component.closeModal()).not.toThrow();
    });
  });
});
