import React, { useState, useEffect } from 'react';
import { useIntl } from 'react-intl';
import {
  Page,
  useNotification,
  useRBAC,
  useFetchClient,
} from '@strapi/strapi/admin';
import {
  Main,
  ContentLayout,
  HeaderLayout,
  Button,
  Flex,
  Typography,
  Grid,
  GridItem,
  TextInput,
  Textarea,
  ToggleInput,
  NumberInput,
} from '@strapi/design-system';
import Check from '@strapi/icons/Check';
import pluginPermissions from '../../permissions';
import { getTrad } from '../../utils';
import layout from './utils/layout';
import schema from './utils/schema';
import { getRequestURL } from '../../utils';

const SettingsPage = () => {
  const { formatMessage } = useIntl();
  const { toggleNotification } = useNotification();
  const { post, put, get } = useFetchClient();

  const {
    isLoading: isLoadingForPermissions,
    allowedActions: { canUpdate },
  } = useRBAC(pluginPermissions.updateSettings);

  const [settings, setSettings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    get(getRequestURL('settings'))
      .then(({ data }) => {
        setSettings(data.settings);
        setIsLoading(false);
      })
      .catch(() => {
        toggleNotification({
          type: 'danger',
          message: formatMessage({
            id: getTrad('notification.error'),
            defaultMessage: 'An error occurred',
          }),
        });
        setIsLoading(false);
      });
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async () => {
    try {
      await schema.validate(settings, { abortEarly: false });
    } catch (err) {
      const validationErrors = {};
      err.inner.forEach((e) => {
        validationErrors[e.path] = e.message;
      });
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    try {
      await put(getRequestURL('settings'), settings);
      toggleNotification({
        type: 'success',
        message: formatMessage({
          id: getTrad('notification.success.saved'),
          defaultMessage: 'Saved',
        }),
      });
    } catch {
      toggleNotification({
        type: 'danger',
        message: formatMessage({
          id: getTrad('notification.error'),
          defaultMessage: 'An error occurred',
        }),
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || isLoadingForPermissions) {
    return (
      <Main aria-busy="true">
        <HeaderLayout
          title={formatMessage({
            id: getTrad('Header.Settings'),
            defaultMessage: 'Passwordless Plugin',
          })}
        />
        <ContentLayout>
          <Page.Loading />
        </ContentLayout>
      </Main>
    );
  }

  if (!settings) {
    return null;
  }

  const renderInput = (field) => {
    const value = settings[field.name] ?? (field.type === 'bool' ? false : '');
    const error = errors[field.name];
    const label = formatMessage({
      id: field.intlLabel.id,
      defaultMessage: field.intlLabel.defaultMessage,
    });
    const hint = field.description
      ? formatMessage({
          id: field.description.id,
          defaultMessage: field.description.defaultMessage,
        })
      : undefined;

    switch (field.type) {
      case 'bool':
        return (
          <ToggleInput
            label={label}
            hint={hint}
            name={field.name}
            onLabel="On"
            offLabel="Off"
            checked={value}
            onChange={(e) => {
              setSettings((prev) => ({ ...prev, [field.name]: e.target.checked }));
              setErrors((prev) => ({ ...prev, [field.name]: null }));
            }}
            error={error}
          />
        );
      case 'number':
        return (
          <NumberInput
            label={label}
            hint={hint}
            name={field.name}
            value={value}
            onChange={(e) => {
              setSettings((prev) => ({ ...prev, [field.name]: e.target.value ? parseInt(e.target.value, 10) : '' }));
              setErrors((prev) => ({ ...prev, [field.name]: null }));
            }}
            error={error}
          />
        );
      case 'textarea':
        return (
          <Textarea
            label={label}
            hint={hint}
            name={field.name}
            value={value}
            onChange={(e) => {
              setSettings((prev) => ({ ...prev, [field.name]: e.target.value }));
              setErrors((prev) => ({ ...prev, [field.name]: null }));
            }}
            error={error}
          />
        );
      default:
        return (
          <TextInput
            label={label}
            hint={hint}
            name={field.name}
            placeholder={
              field.placeholder
                ? formatMessage({
                    id: field.placeholder.id,
                    defaultMessage: field.placeholder.defaultMessage,
                  })
                : undefined
            }
            value={value}
            onChange={(e) => {
              setSettings((prev) => ({ ...prev, [field.name]: e.target.value }));
              setErrors((prev) => ({ ...prev, [field.name]: null }));
            }}
            error={error}
            type={field.type === 'email' ? 'email' : 'text'}
          />
        );
    }
  };

  return (
    <Main aria-busy={isSaving}>
      <Page.Protect permissions={pluginPermissions.readSettings}>
        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
          <HeaderLayout
            id="title"
            title={formatMessage({
              id: getTrad('Form.title.Settings'),
              defaultMessage: 'Configuration',
            })}
            subtitle={formatMessage({
              id: getTrad('Settings.enabled.description'),
              defaultMessage: 'Enables a secure and seamless emailed link authentication.',
            })}
            primaryAction={
              <Button
                loading={isSaving}
                type="submit"
                disabled={!canUpdate}
                startIcon={<Check />}
                size="L"
              >
                {formatMessage({ id: getTrad('Form.save'), defaultMessage: 'Save' })}
              </Button>
            }
          />
          <ContentLayout>
            <Flex
              direction="column"
              alignItems="stretch"
              gap={4}
              background="neutral0"
              hasRadius
              shadow="filterShadow"
              paddingTop={6}
              paddingBottom={6}
              paddingLeft={7}
              paddingRight={7}
            >
              <Typography variant="delta" as="h2">
                {formatMessage({
                  id: getTrad('Form.title.advancedSettings'),
                  defaultMessage: 'Settings',
                })}
              </Typography>
              <Grid gap={6}>
                {layout.map((field) => (
                  <GridItem key={field.name} col={field.size.col} s={field.size.xs}>
                    {renderInput(field)}
                  </GridItem>
                ))}
              </Grid>
            </Flex>
          </ContentLayout>
        </form>
      </Page.Protect>
    </Main>
  );
};

export default SettingsPage;
