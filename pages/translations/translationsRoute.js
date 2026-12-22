import { tdc } from '../../services/translation'

// Root-only: the languages of the platform and their translations (saas/profiles.py LANGUAGE_PERMISSIONS)
export let translationsRoutes = [
  {
    path: '/list_language',
    name: 'list_language',
    component: () => import('./LanguagesPage.vue'),
    meta: {
      title: tdc('Languages'),
      requiresAuth: true,
      icon: 'translate',
      requiredRole: 'list_language',
    },
  },
  {
    path: '/change_language/:id',
    name: 'change_language',
    component: () => import('./LanguageKeysPage.vue'),
    meta: {
      title: tdc('Translations'),
      requiresAuth: true,
      requiredRole: 'change_language',
    },
  },
]
