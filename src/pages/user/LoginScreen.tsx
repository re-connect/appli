import { NavigationProp } from '@react-navigation/native';
import * as React from 'react';
import { Dimensions, Platform, StyleSheet, Text, View } from 'react-native';
import LoginForm from '../../components/Authentication/LoginForm';
import Screen from '../../components/Screen';
import LanguageSwitch from '../../components/User/LanguageSwitch';
import { config } from '../../config';
import environments from '../../environment';
import ThemeContext from '../../context/ThemeContext';
import { colors } from '../../style';
import ChatButton from '../../components/UI/ChatButton';
import { backendUrl } from '../../appConstants';
import DeviceInfo from "react-native-device-info";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface LoginScreenProps {
  navigation: NavigationProp<any, any>;
}

const styles = StyleSheet.create({
  content: { flex: 1, zIndex: 1 },
  languageSwitchContainer: { position: 'absolute', right: 32, zIndex: 2 },
  versionsContainer: { left: 16, bottom: 16 },
});

const LoginScreen: React.FC<LoginScreenProps> = () => {
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('screen').height;
  const theme = React.useContext(ThemeContext);
  // On Android the app is drawn under the status bar: shift the whole page below it.
  // On iOS the layout already accounts for the status bar and the Dynamic Island.
  const insets = useSafeAreaInsets();
  const contentTop = Platform.OS === 'android' ? insets.top : 0;
  const languageSwitchTop = Platform.OS === 'ios' ? Math.max(insets.top + 8, 40) : insets.top + 20;

  return (
    <Screen>
      <View style={[styles.content, { paddingTop: contentTop }]}>
        <LoginForm />
      </View>
      <View
        style={{
          position: 'absolute',
          backgroundColor: theme.value ? colors.primaryPro : colors.primary,
          height: screenHeight / 2,
          width: screenWidth,
        }}
      />
      <View style={[styles.languageSwitchContainer, { top: languageSwitchTop }]}>
        <LanguageSwitch />
      </View>
      {config.env === 'prod' && <ChatButton />}
      <View style={styles.versionsContainer}>
        <Text>{DeviceInfo.getVersion()}</Text>
        {config.env !== 'prod' && <>
          <Text>{environments && config.env}</Text>
          <Text>{backendUrl}</Text>
          <Text>{DeviceInfo.getBundleId()}</Text>
        </>}
      </View>
    </Screen>
  );
};

export default LoginScreen;
