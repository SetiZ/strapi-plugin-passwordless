import { getFetchClient } from '@strapi/strapi/admin';
import { getRequestURL } from '../../../utils';

const { get, put } = getFetchClient();

const fetchData = async () => {
  const { data } = await get(getRequestURL('settings'));
  return data.settings;
};

const saveSettings = (body) => {
  return put(getRequestURL('settings'), body);
};

export { fetchData, saveSettings };
