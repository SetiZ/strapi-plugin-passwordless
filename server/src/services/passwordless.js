'use strict';

const _ = require('lodash');
const { nanoid } = require('nanoid');
const { sanitize } = require('@strapi/utils');

module.exports = ({ strapi }) => ({
  async initialize() {},

  settings() {
    const pluginStore = strapi.store({
      environment: '',
      type: 'plugin',
      name: 'passwordless',
    });
    return pluginStore.get({ key: 'settings' });
  },

  userSettings() {
    const pluginStore = strapi.store({
      environment: '',
      type: 'plugin',
      name: 'users-permissions',
    });
    return pluginStore.get({ key: 'advanced' });
  },

  async isEnabled() {
    const settings = await this.settings();
    return !!settings.enabled;
  },

  async createUser(user) {
    const userSettings = await this.userSettings();
    const role = await strapi
      .documents('plugin::users-permissions.role')
      .findFirst({ filters: { type: userSettings.default_role } });

    const newUser = {
      email: user.email,
      username: user.username || user.email,
      role: role.id,
    };

    return strapi
      .documents('plugin::users-permissions.user')
      .create({ data: newUser });
  },

  async user(email, username) {
    const settings = await this.settings();
    const user = email ? await this.fetchUser({ email }) : null;

    if (user) {
      return user;
    }

    const userByUsername = username ? await this.fetchUser({ username }) : null;

    if (userByUsername) {
      return userByUsername;
    }

    if (email && settings.createUserIfNotExists) {
      return this.createUser({ email, username });
    }

    return false;
  },

  async sendLoginLink(token) {
    const settings = await this.settings();
    const user = await this.fetchUser({ email: token.email });

    const text = await this.template(settings.message_text, {
      URL: settings.confirmationUrl,
      CODE: token.body,
      USER: user,
    });

    const html = await this.template(settings.message_html, {
      URL: settings.confirmationUrl,
      CODE: token.body,
      USER: user,
    });

    const subject = await this.template(settings.object, {
      URL: settings.confirmationUrl,
      CODE: token.body,
      USER: user,
    });

    const sendData = {
      to: token.email,
      from:
        settings.from_email && settings.from_name
          ? `${settings.from_name} <${settings.from_email}>`
          : undefined,
      replyTo: settings.response_email,
      subject,
      text,
      html,
    };

    return strapi.plugin('email').service('email').send(sendData);
  },

  async createToken(email, context) {
    const settings = await this.settings();
    const { token_length = 20, stays_valid = false } = settings;

    await strapi
      .db.query('plugin::passwordless.token')
      .updateMany({ where: { email }, data: { is_active: false } });

    const body = nanoid(token_length);
    const tokenInfo = {
      email,
      body,
      stays_valid,
      context: JSON.stringify(context),
    };

    return strapi.documents('plugin::passwordless.token').create({ data: tokenInfo });
  },

  updateTokenOnLogin(token) {
    return strapi
      .documents('plugin::passwordless.token')
      .update({
        documentId: token.documentId,
        data: { is_active: Boolean(token.stays_valid), login_date: new Date() },
      });
  },

  async isTokenValid(token) {
    const settings = await this.settings();
    const tokenDate = new Date(token.createdAt).getTime() / 1000;
    const nowDate = new Date().getTime() / 1000;
    return nowDate - tokenDate <= settings.expire_period;
  },

  async deactivateToken(token) {
    await strapi
      .documents('plugin::passwordless.token')
      .update({ documentId: token.documentId, data: { is_active: false } });
  },

  fetchToken(body) {
    return strapi
      .documents('plugin::passwordless.token')
      .findFirst({ filters: { body } });
  },

  async fetchUser(data) {
    const user = await strapi
      .documents('plugin::users-permissions.user')
      .findFirst({ filters: data });

    if (!user) {
      return user;
    }

    const userSchema = strapi.getModel('plugin::users-permissions.user');
    const sanitizedUser = await sanitize.sanitizers.defaultSanitizeOutput(userSchema, user);

    if (!sanitizedUser.email && user.email) {
      sanitizedUser.email = user.email;
    }

    return sanitizedUser;
  },

  template(layout, data) {
    const compiledObject = _.template(layout);
    return compiledObject(data);
  },
});
