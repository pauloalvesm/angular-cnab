/// <reference types="jasmine" />

import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { TransactionListComponent } from './transaction-list.component';
import { TransactionService } from '../../services/transaction/transaction.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';
import { Transaction } from '../../../../core/models/interfaces/transaction.model';
import { TransactionDetailsComponent } from '../transaction-details/transaction-details.component';
import { TransactionUpdateComponent } from '../transaction-update/transaction-update.component';
import { TransactionDeleteComponent } from '../transaction-delete/transaction-delete.component';

describe('TransactionListComponent', () => {
  let component: TransactionListComponent;
  let fixture: ComponentFixture<TransactionListComponent>;

  let transactionServiceSpy: jasmine.SpyObj<TransactionService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  const mockTransactions: Transaction[] = [
    {
      id: 'tx-1',
      type: 1,
      occurrenceDate: '2026-01-01',
      time: '10:00:00',
      amount: 100,
      cpf: '11122233344',
      cardNumber: '1234****5678',
      storeId: 's1',
      storeName: 'Beta Store',
      storeOwnerName: 'Owner B',
    },
    {
      id: 'tx-2',
      type: 2,
      occurrenceDate: '2026-03-01',
      time: '14:00:00',
      amount: 200,
      cpf: '55566677788',
      cardNumber: '8765****4321',
      storeId: 's2',
      storeName: 'Alpha Store',
      storeOwnerName: 'Owner A',
    },
  ];

  beforeEach(async () => {
    transactionServiceSpy = jasmine.createSpyObj('TransactionService', ['getAllTransactions']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanSearchField']);

    transactionServiceSpy.getAllTransactions.and.returnValue(of(mockTransactions));

    await TestBed.configureTestingModule({
      declarations: [TransactionListComponent],
      imports: [FormsModule],
      providers: [
        { provide: TransactionService, useValue: transactionServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(TransactionListComponent);
    component = fixture.componentInstance;
  });

  it('should create the component and load transactions sorted by date descending on init', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(transactionServiceSpy.getAllTransactions).toHaveBeenCalled();
    expect(component.transactions.length).toBe(2);
    expect(component.transactions[0].id).toBe('tx-2');
    expect(component.transactions[1].id).toBe('tx-1');
  });

  describe('Filtering and Pagination', () => {
    beforeEach(() => {
      component.transactions = [
        { id: '1', cpf: '12345678900', storeName: 'Store One' } as any,
        { id: '2', cpf: '98765432100', storeName: 'Super Market' } as any,
        { id: '3', cpf: '11122233344', storeName: 'Store Two' } as any,
      ];
    });

    it('should return all transactions when searchTerm is empty', () => {
      component.searchTerm = '';
      expect(component.filteredTransactions.length).toBe(3);
    });

    it('should filter transactions by cpf or storeName', () => {
      component.searchTerm = 'market';
      expect(component.filteredTransactions.length).toBe(1);
      expect(component.filteredTransactions[0].id).toBe('2');

      component.searchTerm = '123456';
      expect(component.filteredTransactions.length).toBe(1);
      expect(component.filteredTransactions[0].id).toBe('1');
    });

    it('should return paginated transactions based on currentPage and itemsPerPage', () => {
      component.itemsPerPage = 2;
      component.currentPage = 1;

      expect(component.paginatedTransactions.length).toBe(2);
      expect(component.paginatedTransactions[0].id).toBe('1');

      component.currentPage = 2;
      expect(component.paginatedTransactions.length).toBe(1);
      expect(component.paginatedTransactions[0].id).toBe('3');
    });

    it('should reset currentPage to 1 when onSearchChange is called', () => {
      component.currentPage = 4;
      component.onSearchChange();
      expect(component.currentPage).toBe(1);
    });

    it('should update currentPage when onPageChange is called', () => {
      component.onPageChange(3);
      expect(component.currentPage).toBe(3);
    });

    it('should call utility.cleanSearchField on onClearFilters', () => {
      component.onClearFilters();
      expect(utilitySpy.cleanSearchField).toHaveBeenCalledWith(component, 'searchTerm');
    });
  });

  describe('getTransactionTypeName', () => {
    it('should return the name of a valid transaction type enum or "Unknown"', () => {
      const typeName = component.getTransactionTypeName(1);
      expect(typeof typeName).toBe('string');

      const unknownType = component.getTransactionTypeName(9999);
      expect(unknownType).toBe('Unknown');
    });
  });

  describe('loadTransactions', () => {
    it('should handle error when fetching transactions fails', () => {
      const mockError = new Error('API Error');
      transactionServiceSpy.getAllTransactions.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.loadTransactions();

      expect(component.isLoading).toBeFalse();
      expect(console.error).toHaveBeenCalledWith('Error fetching transactions:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Error loading transactions. Please refresh the page.'
      );
    });
  });

  describe('Modal Preparations', () => {
    it('should delegate setTransaction to updateModal in prepareEdit', () => {
      component.updateModal = jasmine.createSpyObj<TransactionUpdateComponent>('TransactionUpdateComponent', ['setTransaction']);

      component.prepareEdit(mockTransactions[0]);

      expect(component.updateModal.setTransaction).toHaveBeenCalledWith(mockTransactions[0]);
    });

    it('should delegate setTransaction to deleteModal in prepareDelete', () => {
      component.deleteModal = jasmine.createSpyObj<TransactionDeleteComponent>('TransactionDeleteComponent', ['setTransaction']);

      component.prepareDelete(mockTransactions[0]);

      expect(component.deleteModal.setTransaction).toHaveBeenCalledWith(mockTransactions[0]);
    });

    it('should delegate setTransactionId to detailsModal in prepareDetails', () => {
      component.detailsModal = jasmine.createSpyObj<TransactionDetailsComponent>('TransactionDetailsComponent', ['setTransactionId']);

      component.prepareDetails('tx-100');

      expect(component.detailsModal.setTransactionId).toHaveBeenCalledWith('tx-100');
    });
  });
});
