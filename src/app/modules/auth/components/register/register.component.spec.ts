/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { AuthService } from '../../services/auth/auth.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;

  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['register']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanForm']);

    await TestBed.configureTestingModule({
      declarations: [RegisterComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component and initialize registerForm', () => {
    expect(component).toBeTruthy();
    expect(component.registerForm).toBeDefined();
    expect(component.registerForm.controls['email']).toBeDefined();
    expect(component.registerForm.controls['password']).toBeDefined();
    expect(component.registerForm.controls['confirmPassword']).toBeDefined();
  });

  describe('Form Validations', () => {
    it('should initialize the form as invalid', () => {
      expect(component.registerForm.valid).toBeFalse();
    });

    it('should validate email format and required fields', () => {
      const emailControl = component.registerForm.controls['email'];
      const passwordControl = component.registerForm.controls['password'];
      const confirmPasswordControl = component.registerForm.controls['confirmPassword'];

      expect(emailControl.hasError('required')).toBeTrue();
      expect(passwordControl.hasError('required')).toBeTrue();
      expect(confirmPasswordControl.hasError('required')).toBeTrue();

      emailControl.setValue('invalid-email');
      expect(emailControl.hasError('email')).toBeTrue();

      emailControl.setValue('user@example.com');
      passwordControl.setValue('123456');
      confirmPasswordControl.setValue('123456');

      expect(component.registerForm.valid).toBeTrue();
    });
  });

  describe('onSubmit', () => {
    it('should not call authService.register if form is invalid', () => {
      component.registerForm.setValue({
        email: '',
        password: '',
        confirmPassword: '',
      });

      component.onSubmit();

      expect(authServiceSpy.register).not.toHaveBeenCalled();
    });

    it('should show danger alert and return if passwords do not match', () => {
      component.registerForm.setValue({
        email: 'user@example.com',
        password: 'password123',
        confirmPassword: 'differentPassword',
      });

      component.onSubmit();

      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('danger', 'Passwords do not match.');
      expect(authServiceSpy.register).not.toHaveBeenCalled();
    });

    it('should register user successfully, close modal, reset form, and show success alert', () => {
      authServiceSpy.register.and.returnValue(of({ message: 'Success' }));
      spyOn(component, 'closeModal');
      spyOn(component.registerForm, 'reset');

      component.registerForm.setValue({
        email: 'user@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });

      component.onSubmit();

      expect(authServiceSpy.register).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(component.closeModal).toHaveBeenCalled();
      expect(component.registerForm.reset).toHaveBeenCalled();
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('success', 'User registered successfully!');
    });

    it('should handle error when registration fails, log error, and show danger alert', () => {
      const mockError = new Error('Email in use');
      authServiceSpy.register.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.registerForm.setValue({
        email: 'user@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });

      component.onSubmit();

      expect(authServiceSpy.register).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(console.error).toHaveBeenCalledWith('Registration Error:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Failed to register. This email might already be in use.'
      );
    });
  });

  describe('closeModal', () => {
    it('should hide modal via bootstrap instance and reset form when modal element exists', () => {
      const dummyModal = document.createElement('div');
      dummyModal.id = 'registerModal';
      document.body.appendChild(dummyModal);

      const hideSpy = jasmine.createSpy('hide');
      (window as any).bootstrap = {
        Modal: {
          getOrCreateInstance: () => ({ hide: hideSpy }),
        },
      };
      spyOn(component.registerForm, 'reset');

      component.closeModal();

      expect(hideSpy).toHaveBeenCalled();
      expect(component.registerForm.reset).toHaveBeenCalled();

      document.body.removeChild(dummyModal);
    });

    it('should do nothing if registerModal element does not exist in DOM', () => {
      const modalElement = document.getElementById('registerModal');
      if (modalElement) {
        modalElement.remove();
      }

      spyOn(component.registerForm, 'reset');

      component.closeModal();

      expect(component.registerForm.reset).not.toHaveBeenCalled();
    });
  });

  describe('onClear', () => {
    it('should call utility.cleanForm with registerForm', () => {
      component.onClear();
      expect(utilitySpy.cleanForm).toHaveBeenCalledWith(component.registerForm);
    });
  });
});
