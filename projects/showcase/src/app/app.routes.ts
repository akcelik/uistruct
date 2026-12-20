import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/landing.page').then((m) => m.LandingPage),
  },
  {
    path: 'get-started',
    loadComponent: () => import('./pages/get-started.page').then((m) => m.GetStartedPage),
  },
  {
    path: 'foundations/theming',
    loadComponent: () => import('./pages/overview.page').then((m) => m.OverviewPage),
  },
  {
    path: 'foundations/controls',
    loadComponent: () => import('./pages/control-heights.page').then((m) => m.ControlHeightsPage),
  },
  {
    path: 'foundations/labels',
    loadComponent: () => import('./pages/labels.page').then((m) => m.LabelsPage),
  },
  {
    path: 'foundations/icons',
    loadComponent: () => import('./pages/icons.page').then((m) => m.IconsPage),
  },
  {
    path: 'playground',
    loadComponent: () => import('./pages/playground.page').then((m) => m.PlaygroundPage),
  },
  {
    path: 'guidelines',
    loadComponent: () => import('./pages/guidelines.page').then((m) => m.GuidelinesPage),
  },
  {
    path: 'theme-playground',
    loadComponent: () => import('./pages/theme-playground.page').then((m) => m.ThemePlaygroundPage),
  },
  {
    path: 'components/:id',
    loadComponent: () => import('./docs/component-page').then((m) => m.ComponentPage),
  },
  {
    path: 'scenarios/dashboard',
    loadComponent: () => import('./scenarios/dashboard.page').then((m) => m.DashboardPage),
  },
  {
    path: 'scenarios/inventory',
    loadComponent: () => import('./scenarios/inventory.page').then((m) => m.InventoryPage),
  },
  {
    path: 'scenarios/host',
    loadComponent: () => import('./scenarios/host-detail.page').then((m) => m.HostDetailPage),
  },
  {
    path: 'scenarios/fill-height',
    loadComponent: () => import('./scenarios/fill-height.page').then((m) => m.FillHeightPage),
  },
  {
    path: 'scenarios/glass-pane',
    loadComponent: () => import('./scenarios/glass-pane.page').then((m) => m.GlassPanePage),
  },
  {
    path: 'scenarios/vm-settings',
    loadComponent: () => import('./scenarios/vm-settings.page').then((m) => m.VmSettingsPage),
  },
  {
    path: 'scenarios/new-cluster',
    loadComponent: () => import('./scenarios/cluster-wizard.page').then((m) => m.ClusterWizardPage),
  },
  {
    path: 'scenarios/sign-in',
    loadComponent: () => import('./scenarios/sign-in.page').then((m) => m.SignInPage),
  },
  {
    path: 'scenarios/fabric',
    loadComponent: () => import('./scenarios/fabric.page').then((m) => m.FabricPage),
  },
  {
    path: 'scenarios/states',
    loadComponent: () => import('./scenarios/states.page').then((m) => m.StatesPage),
  },
  {
    path: 'scenarios/alerts',
    loadComponent: () => import('./scenarios/alerts.page').then((m) => m.AlertsPage),
  },
  { path: 'scenarios', pathMatch: 'full', redirectTo: 'scenarios/dashboard' },
  { path: '**', redirectTo: '' },
];
