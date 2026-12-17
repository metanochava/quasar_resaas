import { tdc } from '../../services/translation'



export let entityRoutes = [
  {
    path: '/list_entity',
    name: 'list_entity',
    component: () => import('./EntityLPage.vue'),
    meta: {
      title: tdc('View of') + ' ' + tdc('entity'),
      requiresAuth: true,
      icon: 'list',
      requiredRole: 'list_entity',
    },
  },
  {
    path: '/add_entity',
    name: 'add_entity',
    component: () => import('./EntitySEPage.vue'),
    meta: {
      title: tdc('Add') + ' ' + tdc('entity'),
      requiresAuth: true,
      icon: 'add',
      requiredRole: 'add_entity',
    },
  },
  {
    path: '/change_entity/:id',
    name: 'change_entity',
    component: () => import('./EntitySEPage.vue'),
    meta: {
      title: tdc('Edit') + ' ' + tdc('entity'),
      requiresAuth: true,
      icon: 'edit',
      requiredRole: 'change_entity',
    },
  },
  {
    // the Entity's theme (its own page, not a dialog of the edit page)
    path: '/appearance_entity/:id',
    name: 'appearance_entity',
    component: () => import('./EntityAppearancePage.vue'),
    meta: {
      title: tdc('Appearance') + ' ' + tdc('entity'),
      requiresAuth: true,
      icon: 'palette',
      requiredRole: 'change_entity',
    },
  },
  {
    path: '/view_entity/:id',
    name: 'view_entity',
    // same page as change_entity (layout, management panels, theme route)
    component: () => import('./EntitySEPage.vue'),
    meta: {
      title: tdc('View') + ' ' + tdc('entity'),
      requiresAuth: true,
      icon: 'visibility',
      requiredRole: 'view_entity',
    },
  }
]
