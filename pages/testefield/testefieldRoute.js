import { tdc } from '../../services/translation'


export let testefieldRoutes = [
  {
    path: '/list_testefield',
    name: 'list_testefield',
    component: () => import('./TestefieldLPage.vue'),
    meta: {
      title: tdc('View of') + ' ' + tdc('Testefield'),
      requiresAuth: true,
      icon: 'science',
      requiredRole: 'list_testefield',
    },
  },
]
