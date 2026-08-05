/// <reference types="jasmine" />

import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { StoreListComponent } from './store-list.component';
import { StoreService } from '../../services/store/store.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';
import { Store } from '../../../../core/models/interfaces/store.model';
import { StoreDetailsComponent } from '../store-details/store-details.component';
import { StoreUpdateComponent } from '../store-update/store-update.component';
import { StoreDeleteComponent } from '../store-delete/store-delete.component';

describe('StoreListComponent', () => {
  let component: StoreListComponent;
  let fixture: ComponentFixture<StoreListComponent>;

  let storeServiceSpy: jasmine.SpyObj<StoreService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  const mockStores: Store[] = [
    { id: '1', name: 'Zeta Store', ownerName: 'Alice', transactions: [] },
    { id: '2', name: 'Alpha Store', ownerName: 'Bob', transactions: [] },
    { id: '3', name: 'Beta Store', ownerName: 'Charlie', transactions: [] },
  ];

  beforeEach(async () => {
    storeServiceSpy = jasmine.createSpyObj('StoreService', ['getAllStores']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanSearchField']);

    storeServiceSpy.getAllStores.and.returnValue(of(mockStores));

    await TestBed.configureTestingModule({
      declarations: [StoreListComponent],
      imports: [FormsModule],
      providers: [
        { provide: StoreService, useValue: storeServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(StoreListComponent);
    component = fixture.componentInstance;
  });

  it('should create the component and load stores on init', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(storeServiceSpy.getAllStores).toHaveBeenCalled();
    expect(component.stores.length).toBe(3);
    expect(component.stores[0].name).toBe('Alpha Store');
    expect(component.stores[1].name).toBe('Beta Store');
    expect(component.stores[2].name).toBe('Zeta Store');
  });

  describe('Filtering and Pagination', () => {
    beforeEach(() => {
      component.stores = [
        { id: '1', name: 'Alpha Market', ownerName: 'John', transactions: [] },
        { id: '2', name: 'Beta Supermarket', ownerName: 'Mary', transactions: [] },
        { id: '3', name: 'Gamma Store', ownerName: 'John', transactions: [] },
      ];
    });

    it('should return all stores when searchTerm is empty', () => {
      component.searchTerm = '';
      expect(component.filteredStores.length).toBe(3);
    });

    it('should filter stores by name or ownerName', () => {
      component.searchTerm = 'market';
      expect(component.filteredStores.length).toBe(2);

      component.searchTerm = 'mary';
      expect(component.filteredStores.length).toBe(1);
      expect(component.filteredStores[0].name).toBe('Beta Supermarket');
    });

    it('should return paginated stores based on currentPage and itemsPerPage', () => {
      component.itemsPerPage = 2;
      component.currentPage = 1;

      expect(component.paginatedStores.length).toBe(2);
      expect(component.paginatedStores[0].name).toBe('Alpha Market');

      component.currentPage = 2;
      expect(component.paginatedStores.length).toBe(1);
      expect(component.paginatedStores[0].name).toBe('Gamma Store');
    });

    it('should reset currentPage to 1 when onSearchChange is called', () => {
      component.currentPage = 3;
      component.onSearchChange();
      expect(component.currentPage).toBe(1);
    });

    it('should set currentPage when onPageChange is called', () => {
      component.onPageChange(4);
      expect(component.currentPage).toBe(4);
    });

    it('should call utility.cleanSearchField on onClearFilters', () => {
      component.onClearFilters();
      expect(utilitySpy.cleanSearchField).toHaveBeenCalledWith(component, 'searchTerm');
    });
  });

  describe('loadStores', () => {
    it('should handle error when fetching stores fails', () => {
      const mockError = new Error('API Error');
      storeServiceSpy.getAllStores.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.loadStores();

      expect(component.isLoading).toBeFalse();
      expect(console.error).toHaveBeenCalledWith('Error fetching CNAB records:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Error loading store list. Please refresh the page.'
      );
    });
  });

  describe('Modal Preparations', () => {
    it('should delegate setStoreId to detailsModal in prepareDetails', () => {
      component.detailsModal = jasmine.createSpyObj<StoreDetailsComponent>('StoreDetailsComponent', ['setStoreId']);

      component.prepareDetails('123');

      expect(component.detailsModal.setStoreId).toHaveBeenCalledWith('123');
    });

    it('should delegate setStore to updateModal in prepareEdit', () => {
      component.updateModal = jasmine.createSpyObj<StoreUpdateComponent>('StoreUpdateComponent', ['setStore']);

      component.prepareEdit(mockStores[0]);

      expect(component.updateModal.setStore).toHaveBeenCalledWith(mockStores[0]);
    });

    it('should delegate setStore to deleteModal in prepareDelete', () => {
      component.deleteModal = jasmine.createSpyObj<StoreDeleteComponent>('StoreDeleteComponent', ['setStore']);

      component.prepareDelete(mockStores[0]);

      expect(component.deleteModal.setStore).toHaveBeenCalledWith(mockStores[0]);
    });
  });
});
