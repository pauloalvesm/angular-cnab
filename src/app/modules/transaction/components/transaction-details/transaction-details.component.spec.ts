/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TransactionDetailsComponent } from './transaction-details.component';
import { TransactionService } from '../../services/transaction/transaction.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Transaction } from '../../../../core/models/interfaces/transaction.model';

describe('TransactionDetailsComponent', () => {
  let component: TransactionDetailsComponent;
  let fixture: ComponentFixture<TransactionDetailsComponent>;

  let transactionServiceSpy: jasmine.SpyObj<TransactionService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;

  const mockTransaction: Transaction = {
    id: 'tx-100',
    type: 1,
    occurrenceDate: '2026-03-01',
    time: '12:00:00',
    amount: 150.75,
    cpf: '12345678900',
    cardNumber: '1234****5678',
    storeId: 'store-1',
    storeName: 'Test Store',
    storeOwnerName: 'Owner Name',
  };

  beforeEach(async () => {
    transactionServiceSpy = jasmine.createSpyObj('TransactionService', ['getTransactionById']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);

    await TestBed.configureTestingModule({
      declarations: [TransactionDetailsComponent],
      providers: [
        { provide: TransactionService, useValue: transactionServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  describe('getTransactionTypeName', () => {
    it('should return a valid enum name string or "Unknown" for invalid type', () => {
      const typeName = component.getTransactionTypeName(1);
      expect(typeof typeName).toBe('string');

      const unknownType = component.getTransactionTypeName(9999);
      expect(unknownType).toBe('Unknown');
    });
  });

  describe('setTransactionId', () => {
    it('should fetch transaction details successfully and update component state', () => {
      transactionServiceSpy.getTransactionById.and.returnValue(of(mockTransaction));

      component.setTransactionId('tx-100');

      expect(transactionServiceSpy.getTransactionById).toHaveBeenCalledWith('tx-100');
      expect(component.transaction).toEqual(mockTransaction);
      expect(component.isLoading).toBeFalse();
    });

    it('should handle error when fetching transaction details fails', () => {
      const mockError = new Error('Fetch Error');
      transactionServiceSpy.getTransactionById.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.setTransactionId('tx-100');

      expect(transactionServiceSpy.getTransactionById).toHaveBeenCalledWith('tx-100');
      expect(component.isLoading).toBeFalse();
      expect(console.error).toHaveBeenCalledWith('Error fetching transaction details:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to load transaction details. Please try again.'
      );
    });
  });
});
