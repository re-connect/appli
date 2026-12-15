import { NavigationProp, ParamListBase, RouteProp } from '@react-navigation/native';
import * as React from 'react';
import { Text } from 'react-native';
import { colors } from '../style';
import { SettingsButton, TabBarButton } from './Components';
import { getTabStackIcon } from '../services/navigation';
import { isMember } from '../helpers/userHelpers';
import i18n from '../services/translation';

const settingsScreens = ['Chat', 'Profile', 'SettingsIndex', 'Centers', 'TermsOfUse', 'LegalNotices', 'PrivacyPolicy', 'Pitches', 'Soliguide'];

export const getTabScreenOptions =
  (t: any) =>
    ({ route }: { route: RouteProp<ParamListBase, string> }) => ({
      tabBarIcon: getTabStackIcon(route),
      tabBarButton: TabBarButton,
      // Two lines and shrink-to-fit so the label stays readable with large text sizes (RAAM 4.3).
      tabBarLabel: ({ color }: { color: string }) => (
        <Text
          style={{ color, fontSize: 10, textAlign: 'center' }}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
        >
          {t(route.name.toLowerCase())}
        </Text>
      ),
      tabBarAccessibilityLabel: t(route.name.toLowerCase()),
      tabBarActiveTintColor: isMember ? colors.primaryPro : colors.primary,
      tabBarInactiveTintColor: 'gray',
      tabBarStyle: { backgroundColor: 'white' },
    });

export const getHeader =
  (title: string) =>
    ({ navigation, route }: { navigation: NavigationProp<any, any>, route: RouteProp<any, any> }) => ({
      title,
      headerStyle: { backgroundColor: isMember ? colors.blue : colors.green },
      headerTintColor: colors.white,
      headerBackAccessibilityLabel: i18n.t('a11y_back'),
      headerRight: settingsScreens.includes(route.name) ? undefined : () => <SettingsButton navigation={navigation} />,
    });
