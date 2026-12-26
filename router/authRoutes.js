


export const authRoutes = [
  // '/': the public site of this host's EntityType (services/entityTypeSites.js),
  // in the login's layout. First, so it wins over the MainLayout parents that
  // also match '/'.
  {
    path: '/',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      { path: '', component: () => import('../pages/EntityTypeSitePage.vue'), name: 'site' },
    ],
  },
  // compatibility: reset links e-mailed before the backend built them on the
  // real route (/#/resetpassword/<uidb64>/<token>?redirect_url=) - keep them
  // working; the query string is dropped
  {
    path: '/resetpassword/:uidb64/:token',
    redirect: to => ({ name: 'resetPasswordConfirm', params: to.params }),
  },
  // a printed document's QR code (django_resaas core/printing/verify.py):
  // public, no session - says whether this system issued it and its state
  {
    path: '/v/:token',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      { path: '', component: () => import('../pages/print/PrintVerifyPage.vue'), name: 'printVerify' },
    ],
  },
  // queues (django_resaas.queues): a ticket's QR code and the waiting-room
  // screen - public, no session, the random token is the only key
  {
    path: '/q/ticket/:token',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      { path: '', component: () => import('../pages/queues/QueueTicketPage.vue'), name: 'queueTicket' },
    ],
  },
  { path: '/q/display/:token', component: () => import('../pages/queues/QueueDisplayPage.vue'), name: 'queueDisplay' },
  {
    path: '/auth/',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      { path: 'login', component: () => import('./../pages/auth/LoginPage.vue'), name: 'login' },
      { path: 'register', component: () => import('./../pages/auth/RegisterPage.vue'), name: 'registarUser' },
      { path: 'forgot-password', component: () => import('./../pages/auth/ForgotPasswordPage.vue'), name: 'esquecerpassword' },
      { path: 'resetpassword/:uidb64/:token', component: () => import('./../pages/auth/ResetPasswordConfirmPage.vue'), name: 'resetPasswordConfirm' },
    ],
  },
  // single sign-on between domains (services/sso.js): central steps
  // (/sso, /sso/adopt) and the client's return (/sso/callback)
  {
    path: '/sso',
    component: () => import('../layouts/AuthLayout.vue'),
    children: [
      { path: '', component: () => import('./../pages/auth/SsoPage.vue'), name: 'ssoAuthorize' },
      { path: 'adopt', component: () => import('./../pages/auth/SsoPage.vue'), name: 'ssoAdopt' },
      { path: 'callback', component: () => import('./../pages/auth/SsoPage.vue'), name: 'ssoCallback' },
      // a session resumed from the API cookie (authGuard) with nothing chosen
      // here yet: the Entity -> Branch -> Group choice, without signing in
      { path: 'resume', component: () => import('./../pages/auth/SsoPage.vue'), name: 'ssoResume' },
    ],
  },
  // there is no '/home' any more (WelcomeGuestPage was removed): the site at
  // '/' handles signed-in users too; '/home' is a "not found" like any other

]