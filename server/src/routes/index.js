'use strict';

module.exports = {
  admin: {
    type: 'admin',
    routes: [
      {
        method: 'GET',
        path: '/',
        handler: 'passwordless.index',
        config: { policies: [] },
      },
      {
        method: 'GET',
        path: '/settings',
        handler: 'passwordless.getSettings',
        config: {
          policies: [
            {
              name: 'admin::hasPermissions',
              config: {
                actions: ['plugin::passwordless.settings.read'],
              },
            },
          ],
        },
      },
      {
        method: 'PUT',
        path: '/settings',
        handler: 'passwordless.updateSettings',
        config: {
          policies: [
            {
              name: 'admin::hasPermissions',
              config: {
                actions: ['plugin::passwordless.settings.update'],
              },
            },
          ],
        },
      },
    ],
  },
  'content-api': {
    type: 'content-api',
    routes: [
      {
        method: 'GET',
        path: '/login',
        handler: 'auth.login',
        config: { auth: false },
      },
      {
        method: 'POST',
        path: '/send-link',
        handler: 'auth.sendLink',
        config: { auth: false },
      },
    ],
  },
};
