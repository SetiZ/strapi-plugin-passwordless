'use strict';

const { sanitize } = require('@strapi/utils');

const emailRegExp = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

module.exports = {
  async login(ctx) {
    const { loginToken } = ctx.query;
    const { passwordless } = strapi.plugin('passwordless').services;
    const { user: userService, jwt: jwtService } = strapi.plugin('users-permissions').services;
    const isEnabled = await passwordless.isEnabled();

    if (!isEnabled) {
      return ctx.badRequest('plugin.disabled');
    }

    if (!loginToken) {
      return ctx.badRequest('token.invalid');
    }

    const token = await passwordless.fetchToken(loginToken);

    if (!token || !token.is_active) {
      return ctx.badRequest('token.invalid');
    }

    const isValid = await passwordless.isTokenValid(token);

    if (!isValid) {
      await passwordless.deactivateToken(token);
      return ctx.badRequest('token.invalid');
    }

    await passwordless.updateTokenOnLogin(token);

    const user = await strapi
      .documents('plugin::users-permissions.user')
      .findFirst({ filters: { email: token.email } });

    if (!user) {
      return ctx.badRequest('wrong.email');
    }

    if (user.blocked) {
      return ctx.badRequest('blocked.user');
    }

    if (!user.confirmed) {
      await userService.edit(user.documentId, { confirmed: true });
    }

    const userSchema = strapi.getModel('plugin::users-permissions.user');
    const sanitizedUserInfo = await sanitize.sanitizers.defaultSanitizeOutput(userSchema, user);

    let context;
    try {
      context = JSON.parse(token.context);
    } catch (e) {
      context = typeof token.context === 'object' ? token.context : {};
    }

    ctx.send({
      jwt: jwtService.issue({ id: user.documentId }),
      user: sanitizedUserInfo,
      context,
    });
  },

  async sendLink(ctx) {
    const { passwordless } = strapi.plugin('passwordless').services;
    const isEnabled = await passwordless.isEnabled();

    if (!isEnabled) {
      return ctx.badRequest('plugin.disabled');
    }

    const params = ctx.request.body;
    const email = params.email ? params.email.trim().toLowerCase() : null;
    const context = params.context || {};
    const username = params.username || null;

    const isEmail = email && emailRegExp.test(email);

    if (email && !isEmail) {
      return ctx.badRequest('wrong.email');
    }

    let user;
    try {
      user = await passwordless.user(email, username);
    } catch (e) {
      return ctx.badRequest('wrong.user');
    }

    if (!user) {
      return ctx.badRequest('wrong.email');
    }

    if (email && user.email !== email) {
      return ctx.badRequest('wrong.user');
    }

    if (user.blocked) {
      return ctx.badRequest('blocked.user');
    }

    try {
      const token = await passwordless.createToken(user.email, context);
      await passwordless.sendLoginLink(token);
      ctx.send({
        email,
        username,
        sent: true,
      });
    } catch (err) {
      return ctx.badRequest(err);
    }
  },
};
