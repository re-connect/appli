import * as React from 'react';
import { UseBooleanActions } from 'react-hanger/array';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { colors } from '../../style';
import { ProfileItemInterface } from './ProfileItem';
import Text from './Text';
import Icon from './Icon';
import { useTranslation } from 'react-i18next';

const ICON_SLOT_WIDTH = 56;

const styles = StyleSheet.create({
  icon: { fontSize: 20, marginHorizontal: 0, color: colors.white },
  iconSlot: { width: ICON_SLOT_WIDTH, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  action: { alignSelf: 'stretch', width: ICON_SLOT_WIDTH, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1, fontSize: 18, color: colors.white, textAlign: 'center', fontWeight: 'bold' },
  wrapper: {
    opacity: 0.6,
    paddingVertical: 17,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
});

interface Props {
  item: ProfileItemInterface;
  handleSubmit: () => void;
  showForm: boolean;
  showFormActions: UseBooleanActions;
  userColor: string;
  isUpdating: boolean;
}

const ProfileItemHeader: React.FC<Props> = ({
  handleSubmit,
  showForm,
  showFormActions,
  item: { iconName, label, readOnly },
  userColor,
  isUpdating,
}) => {
  const onPress = showForm ? handleSubmit : showFormActions.setTrue;
  const { t } = useTranslation();

  return (
    <View style={[styles.wrapper, { backgroundColor: userColor }]}>
      <View style={styles.iconSlot}>
        {!iconName ? null : <Icon style={styles.icon} name={iconName} color={colors.gray} />}
      </View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.iconSlot}>
        {readOnly ? null : (
          <TouchableOpacity
            style={styles.action}
            onPress={onPress}
            disabled={isUpdating}
            accessibilityRole='button'
            accessibilityLabel={`${t(showForm ? 'a11y_save' : 'a11y_edit')} ${t(label)}`}
            accessibilityState={{ busy: isUpdating, disabled: isUpdating }}>
            {isUpdating ? (
              <ActivityIndicator size='small' color={colors.white} />
            ) : (
              <Icon style={styles.icon} name={showForm ? 'save' : 'pen'} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default ProfileItemHeader;
