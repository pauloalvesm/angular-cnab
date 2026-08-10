/// <reference types="jasmine" />

import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TransactionDeleteComponent } from './transaction-delete.component';
import { TransactionService } from '../../services/transaction/transaction.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Transaction } from '../../../../core/models/interfaces/transaction.model';

describe('TransactionDeleteComponent', () => {
  let component: TransactionDeleteComponent;
  let fixture: ComponentFixture<TransactionDeleteComponent>;

  let transactionServiceSpy: jasmine.SpyObj<TransactionService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;

  const mockTransaction: Transaction = {
    id: 'tx-123',
    type: 1,
    occurrenceDate: '2026-03-01',
    amount: 100,
    cpf: '12345678900',
    cardNumber: '1234****5678',
    time: '12:00:00',
    storeId: 'store-1',
    storeName: 'Test Store',
    storeOwnerName: 'John Doe',
  };

  beforeEach(async () => {
    transactionServiceSpy = jasmine.createSpyObj('TransactionService', ['deleteTransaction']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);

    await TestBed.configureTestingModule({
      declarations: [TransactionDeleteComponent],
      providers: [
        { provide: TransactionService, useValue: transactionServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionDeleteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('setTransaction', () => {
    it('should set selectedTransaction property', () => {
      component.setTransaction(mockTransaction);
      expect(component.selectedTransaction).toEqual(mockTransaction);
    });
  });

  describe('confirmDelete', () => {
    it('should not call transactionService.deleteTransaction if selectedTransaction is null', () => {
      component.selectedTransaction = null;

      component.confirmDelete();

      expect(transactionServiceSpy.deleteTransaction).not.toHaveBeenCalled();
      expect(component.isDeleting).toBeFalse();
    });

    it('should not call transactionService.deleteTransaction if selectedTransaction.id is missing', () => {
      component.selectedTransaction = { amount: 100 } as any;

      component.confirmDelete();

      expect(transactionServiceSpy.deleteTransaction).not.toHaveBeenCalled();
      expect(component.isDeleting).toBeFalse();
    });

    it('should delete transaction successfully, emit event, close modal, and show success alert', () => {
      transactionServiceSpy.deleteTransaction.and.returnValue(of(void 0));
      spyOn(component, 'closeModal');
      spyOn(component.transactionDeleted, 'emit');

      component.selectedTransaction = mockTransaction;

      component.confirmDelete();

      expect(component.isDeleting).toBeFalse();
      expect(transactionServiceSpy.deleteTransaction).toHaveBeenCalledWith('tx-123');
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.transactionDeleted.emit).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'Transaction deleted successfully!');
    });

    it('should handle error on delete failure, close modal, and show danger alert', () => {
      const mockError = new Error('Unauthorized');
      transactionServiceSpy.deleteTransaction.and.returnValue(throwError(() => mockError));
      spyOn(component, 'closeModal');
      spyOn(console, 'error');

      component.selectedTransaction = mockTransaction;

      component.confirmDelete();

      expect(component.isDeleting).toBeFalse();
      expect(transactionServiceSpy.deleteTransaction).toHaveBeenCalledWith('tx-123');
      expect(console.error).toHaveBeenCalledWith('Error deleting transaction:', mockError);
      expect(component.closeModal).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Transactions can only be deleted by the administrator user.'
      );
    });
  });

  describe('closeModal', () => {
    it('should hide modal via bootstrap instance when modal element exists in DOM', () => {
      const dummyModal = document.createElement('div');
      dummyModal.id = 'transactionDeleteModal';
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
      const modalElement = document.getElementById('transactionDeleteModal');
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
