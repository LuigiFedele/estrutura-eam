import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AntDesign } from '@expo/vector-icons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import colors from '../../../styles/colors';

type Props = {
  onPressAdd: () => void
  onPressSave: () => void
  onPressDelete: () => void
}

export function Buttons ({onPressAdd, onPressSave, onPressDelete}: Props) {
    return (
        <View style={styles.buttons}>
            <TouchableOpacity style={ [styles.buttonConfig, {backgroundColor: colors.color4}] }
                onPress={onPressAdd}>
                <MaterialIcons name="add" size={30} color="white" />
            </TouchableOpacity>
            <TouchableOpacity style={ [styles.buttonConfig, {backgroundColor: colors.color4}] } 
                onPress={onPressSave}>
                <AntDesign name="check" size={30} color="white" />
            </TouchableOpacity>
            <TouchableOpacity style={ [styles.buttonConfig, {backgroundColor: colors.color5}] }
                onPress={onPressDelete}>
                <MaterialIcons name="delete" size={30} color="white" />
            </TouchableOpacity>
      </View>

    )
}

const styles = StyleSheet.create({
    buttons:{
      flexDirection:'row',
      gap: 15
    },
    buttonConfig:{
      padding: 6,
      borderRadius: 99,
    }
})
  