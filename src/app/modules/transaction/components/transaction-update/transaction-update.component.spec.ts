/// <reference types="jasmine" />

import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { TransactionUpdateComponent } from './transaction-update.component';
import { TransactionService } from '../../services/transaction/transaction.service';
import { StoreService } from '../../../store/services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';
import { Store } from '../../../../core/models/interfaces/store.model';

describe('TransactionUpdateComponent', () => {
  let component: TransactionUpdateComponent;
  let fixture: ComponentFixture<TransactionUpdateComponent>;

  let transactionServiceSpy: jasmine.SpyObj<TransactionService>;
  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  const mockStores: Store[] = [
    { id: '1', name: 'Zeta Store', ownerName: 'Alice', transactions: [] },
    { id: '2', name: 'Alpha Store', ownerName: 'Bob', transactions: [] },
  ];

  beforeEach(async () => {
    transactionServiceSpy = jasmine.createSpyObj('TransactionService', ['updateTransaction']);
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['getAllStores']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanForm', 'formatCpf', 'formatCard']);

    utilitySpy.formatCpf.and.callFake((cpf: string) => `formatted-${cpf}`);
    utilitySpy.formatCard.and.callFake((card: string) => `formatted-${card}`);
    storeServiceSpy.getAllStores.and.returnValue(of(mockStores));

    await TestBed.configureTestingModule({
      declarations: [TransactionUpdateComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: TransactionService, useValue: transactionServiceSpy },
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionUpdateComponent);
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

      expect(console.error).toHaveBeenCalledWith('Error loading stores for update modal:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to load stores for update.'
      );
    });
  });

  describe('setTransaction', () => {
    it('should populate currentTransactionId and patch form values using utility formatters', () => {
      const mockTransaction = {
        id: 'tx-100',
        type: 1,
        amount: 250.75,
        cpf: '12345678900',
        cardNumber: '432187654321',
        occurrenceDate: '2026-03-15T10:00:00.000Z',
        storeId: '2',
      };

      component.setTransaction(mockTransaction);

      expect(utilitySpy.formatCpf).toHaveBeenCalledWith('12345678900');
      expect(utilitySpy.formatCard).toHaveBeenCalledWith('432187654321');
      expect(component.transactionForm.value).toEqual({
        type: '1',
        amount: 250.75,
        cpf: 'formatted-12345678900',
        cardNumber: 'formatted-432187654321',
        occurrenceDate: '2026-03-15',
        storeId: '2',
      });
    });
  });

  describe('onSubmit', () => {
    it('should not call transactionService.updateTransaction if form is invalid', () => {
      component.setTransaction({
        id: 'tx-100',
        type: 1,
        amount: 100,
        cpf: '123',
        cardNumber: '123',
        occurrenceDate: '2026-03-01T00:00:00',
        storeId: '1',
      });
      component.transactionForm.controls['amount'].setValue(0);

      component.onSubmit();

      expect(transactionServiceSpy.updateTransaction).not.toHaveBeenCalled();
      expect(component.isSaving).toBeFalse();
    });

    it('should not call transactionService.updateTransaction if currentTransactionId is null', () => {
      component.transactionForm.setValue({
        type: '1',
        amount: '100',
        cpf: '123.456.789-00',
        cardNumber: '1234****5678',
        occurrenceDate: '2026-03-01',
        storeId: '1',
      });

      component.onSubmit();

      expect(transactionServiceSpy.updateTransaction).not.toHaveBeenCalled();
      expect(component.isSaving).toBeFalse();
    });

    it('should update transaction successfully with matched store info', () => {
      component.stores = [
        { id: '2', name: 'Alpha Store', ownerName: 'Bob', transactions: [] },
      ];
      transactionServiceSpy.updateTransaction.and.returnValue(of(void 0 as any));
      spyOn(component, 'closeModal');
      spyOn(component.transactionUpdated, 'emit');

      component.setTransaction({
        id: 'tx-100',
        type: 1,
        amount: 200,
        cpf: '123.456.789-00',
        cardNumber: '1234****5678',
        occurrenceDate: '2026-03-01T00:00:00',
        storeId: '2',
      });

      component.onSubmit();

      expect(transactionServiceSpy.updateTransaction).toHaveBeenCalledWith(
        'tx-100',
        {
          id: 'tx-100',
          type: 1,
          occurrenceDate: '2026-03-01',
          amount: 200,
          cpf: '12345678900',
          cardNumber: 'formatted-1234****5678',
          storeId: '2',
          storeName: 'Alpha Store',
          storeOwnerName: 'Bob',
        }
      );
      expect(component.isSaving).toBeFalse();
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.transactionUpdated.emit).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'Transaction updated successfully!');
    });

    it('should fall back to empty strings for store fields when store is not found', () => {
      component.stores = [];
      transactionServiceSpy.updateTransaction.and.returnValue(of(void 0 as any));

      component.setTransaction({
        id: 'tx-100',
        type: 1,
        amount: 200,
        cpf: '12345678900',
        cardNumber: '1234****5678',
        occurrenceDate: '2026-03-01T00:00:00',
        storeId: '999',
      });

      component.onSubmit();

      expect(transactionServiceSpy.updateTransaction).toHaveBeenCalledWith(
        'tx-100',
        jasmine.objectContaining({
          storeId: '999',
          storeName: '',
          storeOwnerName: '',
        })
      );
    });

    it('should handle error when updating transaction fails', () => {
      const mockError = new Error('Update failed');
      transactionServiceSpy.updateTransaction.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.setTransaction({
        id: 'tx-100',
        type: 1,
        amount: 200,
        cpf: '12345678900',
        cardNumber: '1234****5678',
        occurrenceDate: '2026-03-01T00:00:00',
        storeId: '1',
      });

      component.onSubmit();

      expect(component.isSaving).toBeFalse();
      expect(console.error).toHaveBeenCalledWith('Error updating transaction:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to update transaction. Please check the fields.'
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
      dummyModal.id = 'transactionUpdateModal';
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
      const modalElement = document.getElementById('transactionUpdateModal');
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
