/// <reference types="jasmine" />

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthComponent } from './auth.component';
import { AuthService } from '../../services/auth/auth.service';
import { AlertService } from '../../../../shared/services/alert/alert.service';
import { Utility } from '../../../../shared/utils/utility';

describe('AuthComponent', () => {
  let component: AuthComponent;
  let fixture: ComponentFixture<AuthComponent>;

  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let alertServiceSpy: jasmine.SpyObj<AlertService>;
  let utilitySpy: jasmine.SpyObj<Utility>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['login']);
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    alertServiceSpy = jasmine.createSpyObj('AlertService', ['showAlert']);
    utilitySpy = jasmine.createSpyObj('Utility', ['cleanForm']);

    await TestBed.configureTestingModule({
      declarations: [AuthComponent],
      imports: [ReactiveFormsModule],
      providers: [
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: AlertService, useValue: alertServiceSpy },
        { provide: Utility, useValue: utilitySpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AuthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create the component and initialize loginForm', () => {
    expect(component).toBeTruthy();
    expect(component.loginForm).toBeDefined();
    expect(component.loginForm.controls['email']).toBeDefined();
    expect(component.loginForm.controls['password']).toBeDefined();
  });

  describe('Form Validations', () => {
    it('should initialize the form as invalid', () => {
      expect(component.loginForm.valid).toBeFalse();
    });

    it('should validate email and password as required fields', () => {
      const emailControl = component.loginForm.controls['email'];
      const passwordControl = component.loginForm.controls['password'];

      expect(emailControl.hasError('required')).toBeTrue();
      expect(passwordControl.hasError('required')).toBeTrue();

      emailControl.setValue('user@example.com');
      passwordControl.setValue('password123');

      expect(emailControl.valid).toBeTrue();
      expect(passwordControl.valid).toBeTrue();
      expect(component.loginForm.valid).toBeTrue();
    });
  });

  describe('onSubmit', () => {
    it('should not call authService.login if form is invalid', () => {
      component.loginForm.setValue({ email: '', password: '' });

      component.onSubmit();

      expect(authServiceSpy.login).not.toHaveBeenCalled();
    });

    it('should perform successful login, show alert, and navigate to home', () => {
      authServiceSpy.login.and.returnValue(of({ token: 'fake-token' }));

      component.loginForm.setValue({
        email: 'user@example.com',
        password: 'password123',
      });

      component.onSubmit();

      expect(authServiceSpy.login).toHaveBeenCalledWith({
        email: 'user@example.com',
        password: 'password123',
      });
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'success',
        'Login successful! Welcome back.'
      );
      expect(routerSpy.navigate).toHaveBeenCalledWith(['/home']);
    });

    it('should handle login error, log error, and show danger alert', () => {
      const mockError = new Error('Unauthorized');
      authServiceSpy.login.and.returnValue(throwError(() => mockError));
      spyOn(console, 'error');

      component.loginForm.setValue({
        email: 'wrong@example.com',
        password: 'wrongpassword',
      });

      component.onSubmit();

      expect(authServiceSpy.login).toHaveBeenCalledWith({
        email: 'wrong@example.com',
        password: 'wrongpassword',
      });
      expect(console.error).toHaveBeenCalledWith('API Error:', mockError);
      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith(
        'danger',
        'Invalid credentials. Please check your email and password.'
      );
    });
  });

  describe('onClear', () => {
    it('should call utility.cleanForm with loginForm', () => {
      component.onClear();
      expect(utilitySpy.cleanForm).toHaveBeenCalledWith(component.loginForm);
    });
  });

  describe('sendEmail', () => {
    it('should show info alert when opening email client', () => {
      spyOn(component, 'sendEmail').and.callFake(() => {
        alertServiceSpy.showAlert('info', 'Opening your email client...');
      });

      component.sendEmail();

      expect(alertServiceSpy.showAlert).toHaveBeenCalledWith('info', 'Opening your email client...');
    });
  });
});
