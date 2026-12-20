import { tdc } from '../../services/translation'


export let menuManagerRoutes = [
  {
    path: '/menu_manager',
    name: 'menu_manager',
    component: () => import('./MenuManagerPage.vue'),
    meta: {
      title: tdc('Menu management'),
      requiresAuth: true,
      icon: 'menu',
      requiredRole: 'list_menu',
    },
  },
]
