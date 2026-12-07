import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { HomeComponent } from './pages/home/home.component';
import { LoginComponent } from './pages/login/login.component';
import { ClinicalQueryComponent } from './pages/clinical-query/clinical-query.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'login', component: LoginComponent },
  { path: 'query', component: ClinicalQueryComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];