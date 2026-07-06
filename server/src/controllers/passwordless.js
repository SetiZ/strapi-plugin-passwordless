'use strict';

const _ = require('lodash');

module.exports = {
  async index(ctx) {
    ctx.send({ message: 'ok' });
  },

  async getSettings(ctx) {
    const settings = await strapi
      .store({
        environment: '',
        type: 'plugin',
        name: 'passwordless',
        key: 'settings',
      })
      .get();

    ctx.send({ settings });
  },

  async updateSettings(ctx) {
    if (_.isEmpty(ctx.request.body)) {
      return ctx.badRequest(null, [{ messages: [{ id: 'Cannot be empty' }] }]);
    }

    await strapi
      .store({
        environment: '',
        type: 'plugin',
        name: 'passwordless',
        key: 'settings',
      })
      .set({ value: ctx.request.body });

    ctx.send({ ok: true });
  },
};
