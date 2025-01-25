import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { AntDesign } from '@expo/vector-icons';

type Props = {
  onPressRight: () => void
  onPressLeft: () => void
  onPressUp: () => void
  onPressDown: () => void
}

export function JoyStickController() {

    return (
    <View style={styles.container}>
        <TouchableOpacity style={styles.joyVertical} onPress={ () => console.log('up')}>
          <AntDesign name="upcircle" size={45} color={'#999'}/>
        </TouchableOpacity>
        <View style={styles.joyHorinzontal}>
          <TouchableOpacity onPress={ () => console.log('left') }>
            <AntDesign name="leftcircle" size={45} color={'#999'} />
          </TouchableOpacity>
          <TouchableOpacity onPress={ () => console.log('right') }>
            <AntDesign name="rightcircle" size={45} color={'#999'} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.joyVertical} onPress={ () => console.log('down') }>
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