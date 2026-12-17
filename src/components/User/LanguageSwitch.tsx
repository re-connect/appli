import * as React from 'react';
import { useBoolean } from 'react-hanger/array';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
// @ts-ignore
import { colors } from '../../style';
import { Language, allLanguages } from '../../services/translation';
import { useUserLocale } from '../../hooks/UserHooks';
import Icon from '../UI/Icon';
import Flag from '../UI/Flag';
import CustomModal from '../UI/CustomModal';

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.darkGray,
  },
  flag: {
    height: 32,
    marginLeft: 4,
    marginRight: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  languageCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
    width: 100,
  },
  languageCode: {
    color: colors.darkGray,
    textAlign: 'center',
  },
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.darkGrayMoreTransparent,
  },
  rowName: {
    flex: 1,
    marginLeft: 16,
    color: colors.darkGray,
  },
  rowNameSelected: {
    fontWeight: 'bold',
  },
});

const LanguageSwitch: React.FC = () => {
  const { t } = useTranslation();
  const [open, openActions] = useBoolean(false);
  const { updateLocale, currentLanguageCode } = useUserLocale();
  const currentLanguage = allLanguages.find((language: Language) => language.code === currentLanguageCode);

  const selectLanguage = (code: string) => {
    if (code !== currentLanguageCode) {
      updateLocale(code);
    }
    openActions.setFalse();
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.container, styles.flag]}
        onPress={openActions.setTrue}
        accessibilityRole='button'
        accessibilityLabel={`${t('a11y_language')}, ${currentLanguage?.name ?? ''}`}>
        <Flag code={currentLanguage?.flag ?? null} />
        <View style={styles.languageCodeContainer}>
          <Text style={styles.languageCode}>{currentLanguage?.name}</Text>
          <Icon name='chevron-down' color={colors.darkGray} size={16} />
        </View>
      </TouchableOpacity>
      <CustomModal
        visible={open}
        setVisible={openActions.setValue}
        title={t('language')}
        content={allLanguages.map(({ code, bcp47, flag, name }: Language) => {
          const isSelected = code === currentLanguageCode;

          return (
            <TouchableOpacity
              key={code}
              style={styles.row}
              onPress={() => selectLanguage(code)}
              accessibilityRole='button'
              accessibilityLanguage={bcp47}
              accessibilityState={{ selected: isSelected }}>
              <Flag code={flag} />
              <Text style={[styles.rowName, isSelected && styles.rowNameSelected]}>{name}</Text>
              {isSelected && <Icon name='check' color={colors.darkGray} size={16} />}
            </TouchableOpacity>
          );
        })}
      />
    </>
  );
};

export default LanguageSwitch;
