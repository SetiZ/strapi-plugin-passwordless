'use strict';

const store = new Map();

module.exports = async (ctx, next) => {
  const key = `${ctx.request.path}:${ctx.request.ip}`;
  const now = Date.now();
  const interval = 60 * 1000;
  const max = 5;

  const record = store.get(key);

  if (record) {
    const expired = now - record.timestamp > interval;
    if (expired) {
      store.set(key, { count: 1, timestamp: now });
      return next();
    }

    if (record.count >= max) {
      return ctx.tooMany('Too many attempts, please try again in a minute.');
    }

    store.set(key, { count: record.count + 1, timestamp: record.timestamp });
  } else {
    store.set(key, { count: 1, timestamp: now });
  }

  await next();
};
