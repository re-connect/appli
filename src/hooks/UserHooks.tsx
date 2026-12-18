import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import { format } from 'date-fns';
import * as React from 'react';
import { useBoolean } from 'react-hanger/array';
import { Alert } from 'react-native';
import BeneficiaryContext from '../context/BeneficiaryContext';
import CenterContext from '../context/CenterContext';
import ContactContext from '../context/ContactContext';
import DocumentContext from '../context/DocumentContext';
import EventContext from '../context/EventContext';
import LoginTemporisationContext from '../context/LoginTemporisationContext';
import NoteContext from '../context/NoteContext';
import ThemeContext from '../context/ThemeContext';
import UserContext from '../context/UserContext';
import { getTruncatedFullName, isBeneficiary, isPro, updateContainsUsernameFields } from '../helpers/userHelpers';
import { login } from '../services/authentication';
import { LoginFormValues } from '../services/forms';
import { makeRequestv2, makeRequestv3 } from '../services/requests';
import t from '../services/translation';
import { ResetPasswordData, UserField, UserUpdate } from '../types/Users';
import { useFetchInvitations } from './CentersHooks';
import { useTranslation } from 'react-i18next';
import { resetPassword } from '../services/passwordResetter';
import { registerForPushNotifications } from '../services/notificator';

export const useGetLastUsername = () => {
  const { lastUsername, setLastUsername } = React.useContext(UserContext);

  const getLastUsername = React.useCallback(async () => {
    const username = await AsyncStorage.getItem('lastUsername');
    setLastUsername(!username ? '' : username);
  }, [setLastUsername]);

  React.useEffect(() => {
    getLastUsername();
  }, [getLastUsername]);

  return lastUsername;
};

export const useTriggerGetUser = () => {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { user, setUser } = React.useContext(UserContext);
  const { setCurrent } = React.useContext(BeneficiaryContext);
  const theme = React.useContext(ThemeContext);
  const [pendingResetRoute, setPendingResetRoute] = React.useState<string | null>(null);

  // Defer navigation.reset until after React has committed the state updates
  // done by triggerGetUser (setUser, setCurrent, theme). The root Navigator
  // conditionally mounts screens based on `user`, so firing the reset in the
  // same synchronous flow as setUser would target a tree that does not yet
  // contain the destination screen. This effect runs post-commit, once the
  // Navigator has been rebuilt with all authenticated screens registered.
  React.useEffect(() => {
    if (pendingResetRoute === null) return;
    navigation.reset({ routes: [{ name: pendingResetRoute }] });
    setPendingResetRoute(null);
  }, [pendingResetRoute, navigation]);

  const triggerGetUser = React.useCallback(async () => {
    try {
      const lastLanguage = await AsyncStorage.getItem('lastLanguage');
      if (!lastLanguage) {
        await AsyncStorage.setItem('lastLanguage', 'fr');
      } else {
        t.changeLanguage(lastLanguage);
      }
      const token = await AsyncStorage.getItem('accessToken');
      if (!token) {
        if (route.name !== 'Login') {
          setPendingResetRoute('Auth');
        }
        return;
      }
      const newUser = await makeRequestv2('/user');
      if (JSON.stringify(user) !== JSON.stringify(newUser)) {
        setUser(newUser);
      }
      if ((!newUser || !newUser.type_user) && route && route.name !== 'Login') {
        setPendingResetRoute('Auth');
        return;
      }
      if (!newUser) {
        return;
      }
      if (isBeneficiary(newUser)) {
        setCurrent(newUser);
        theme.actions.setFalse();
        setPendingResetRoute(!newUser.question_secrete ? 'Activation' : 'Home');
      } else {
        theme.actions.setTrue();
        setPendingResetRoute('Home');
      }
    } catch (error) {
      if (route.name !== 'Login') {
        setPendingResetRoute('Auth');
      }
    }
  }, [setUser, theme.actions, user, setCurrent, route]);

  return triggerGetUser;
};

export const useGetUser = () => {
  const triggerGetUser = useTriggerGetUser();

  React.useEffect(() => {
    triggerGetUser();
  }, []);

  return triggerGetUser;
};

export const useLogin = () => {
  const [isLoginIn, isLoginInActions] = useBoolean(false);
  const triggerGetUser = useTriggerGetUser();
  const fetchInvitations = useFetchInvitations();
  const { setAttempts } = React.useContext(LoginTemporisationContext);

  const triggerLogin = React.useCallback(
    async (values: LoginFormValues) => {
      try {
        isLoginInActions.setTrue();
        AsyncStorage.setItem('lastUsername', values.username.toLowerCase());
        await login(values.username, values.password, {_accept_terms_of_use: values._accept_terms_of_use});
        await triggerGetUser();
        isLoginInActions.setFalse();
        fetchInvitations();
        registerForPushNotifications();
        setAttempts(0);
      } catch (error) {
        isLoginInActions.setFalse();
        Alert.alert(t.t('wrong_password_or_email'));
        setAttempts(attempt => attempt + 1);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [triggerGetUser, isLoginInActions, fetchInvitations],
  );

  return { isLoginIn, triggerLogin };
};

export const useSetTitleToBenefName = () => {
  const navigation = useNavigation<any>();
  const { current } = React.useContext(BeneficiaryContext);
  const { user } = React.useContext(UserContext);
  const isMember = isPro(user);

  const set = React.useCallback(() => {
    if (isMember) {
      navigation.setOptions({ title: getTruncatedFullName(current) });
    }
  }, [current, navigation, isMember]);

  React.useEffect(() => {
    set();
  }, [isMember, current, set]);
};

export const useUpdateUser = () => {
  const [isUpdating, actions] = useBoolean(false);
  const { user, setUser } = React.useContext(UserContext);
  const { setCurrent } = React.useContext(BeneficiaryContext);
  const navigation = useNavigation<any>();

  const updateUserField = async (newValues: UserUpdate) => {
    actions.setTrue();
      const updatedUser = { ...user, ...newValues };
      if (updatedUser.date_naissance) {
        updatedUser.date_naissance = format(new Date(updatedUser.date_naissance), 'yyyy-MM-dd');
      }
      const newData = await makeRequestv2(`/users/${user?.id}`, 'PUT', updatedUser);
      if (newData) {
        if (isBeneficiary(newData)) {
          setCurrent(newData);
        }
        setUser(newData);
      }
    actions.setFalse();
  }

  const update = React.useCallback(
    async (newValues: Record<UserField, string>) => {
      if (!user) {
        return;
      }
      try {
        if (updateContainsUsernameFields(newValues)) {
          Alert.alert(t.t('warning'), t.t('update_username_field_warning'), [
            { text: t.t('confirm'), onPress: async () => {
              await updateUserField(newValues);
              navigation.navigate('Auth');
            }},
            { text: t.t('cancel'), onPress: () => {}, style: 'cancel' },
          ], {});
        } else {
          updateUserField(newValues);
        }
      } catch (error) {
        actions.setFalse();
        Alert.alert(t.t('error_updating_user'));
      }
    },
    [actions, user, setUser, setCurrent],
  );

  return { isUpdating, update };
};

export const useLogout = () => {
  const [isLoggingOut, isoLggingOutActions] = useBoolean(false);
  const userContext = React.useContext(UserContext);
  const beneficiaryContext = React.useContext(BeneficiaryContext);
  const centerContext = React.useContext(CenterContext);
  const contactContext = React.useContext(ContactContext);
  const documentContext = React.useContext(DocumentContext);
  const eventContext = React.useContext(EventContext);
  const navigation = useNavigation<any>();
  const noteContext = React.useContext(NoteContext);

  const logout = React.useCallback(async () => {
    Alert.alert(
      t.t('log_out_confirm'),
      '',
      [
        {
          text: t.t('yes'),
          onPress: async () => {
            userContext.setUser(null);
            beneficiaryContext.setCurrent(null);
            beneficiaryContext.setList([]);
            centerContext.setList([]);
            contactContext.setList([]);
            documentContext.setList([]);
            eventContext.setList([]);
            noteContext.setList([]);
            await AsyncStorage.removeItem('accessToken');
            isoLggingOutActions.setFalse();
            navigation.navigate('Auth');
          },
        },
        { text: t.t('no'), onPress: isoLggingOutActions.setFalse },
      ],
      { cancelable: true },
    );
  }, [
    navigation,
    userContext,
    isoLggingOutActions,
    beneficiaryContext,
    centerContext,
    contactContext,
    documentContext,
    eventContext,
    noteContext,
  ]);

  return { isoLggingOutActions, isLoggingOut, logout };
};

export const useResetPassword = (username?: string) => {
  const [isResetting, resetActions] = useBoolean(false);
  const navigation = useNavigation<any>();
  const getUser = useTriggerGetUser();

  const reset = React.useCallback(
    async ({ password, currentPassword, confirm }: ResetPasswordData) => {
      try {
        if (!password) {
          return;
        }
        if (password !== confirm) {
          Alert.alert(t.t('form_field_confirm_dont_match'));

          return;
        }
        resetActions.setTrue();
        await resetPassword(password, username, currentPassword);
        await getUser();
        navigation.reset({ routes: [{ name: 'Home' }] });
        resetActions.setFalse();
      } catch (error) {
        resetActions.setFalse();
        Alert.alert(t.t('current_password_wrong'));
      }
    },
    [resetActions, navigation],
  );

  return { isResetting, reset };
};

export const useUserLocale = (): {
  updateLocale: (locale: string) => void;
  currentLanguageCode: string;
} => {
  const { i18n } = useTranslation();
  const [currentLanguageCode, setCurrentLanguageCode] = React.useState<string>('fr');
  AsyncStorage.getItem('lastLanguage').then((lastLanguage: string | null): void => {
    setCurrentLanguageCode(lastLanguage !== null ? lastLanguage : 'fr');
  });

  const updateLocale = (locale: string) => {
    if (locale && locale !== currentLanguageCode) {
      setCurrentLanguageCode(locale);
      AsyncStorage.setItem('lastLanguage', locale);
      i18n.changeLanguage(locale);
      makeRequestv3('/users/switch-locale', 'PATCH', { locale }); //saving last language in backend is not mandatory, it's a bonus
    }
  };

  return { updateLocale, currentLanguageCode };
};
