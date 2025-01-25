import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AntDesign } from '@expo/vector-icons';

type Props = {
  // onPressRight: () => void
  // onPressLeft: () => void
  onPressUp: () => void
  onPressDown: () => void
}

export function JoyStickController({ onPressUp, onPressDown}: Props) {

    return (
    <View style={styles.container}>
        <TouchableOpacity style={styles.joyVertical} onPress={onPressUp}>
          <AntDesign name="upcircle" size={45} color={'#999'}/>
        </TouchableOpacity>
        <View style={styles.joyHorinzontal}>
          <TouchableOpacity >
            <AntDesign name="leftcircle" size={45} color={'#999'} />
          </TouchableOpacity>
          <TouchableOpacity >
            <AntDesign name="rightcircle" size={45} color={'#999'} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.joyVertical} onPress={onPressDown}>
          <AntDesign name="downcircle" size={45} color={'#999'} />
        </TouchableOpacity>
    </View>
    )
}

const styles = StyleSheet.create({
  container:{
    flex:1,
    alignItems: 'center',
  },
  joyHorinzontal:{
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 45,
  },
  joyVertical:{
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
})