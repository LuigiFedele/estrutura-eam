import { View, StyleSheet, TextInputProps } from "react-native";
import { RadioButton } from 'react-native-paper';

interface OptionTypeProps {
  value: string;
  onValueChange: (value: string) => void;
}

export function OptionType({ value, onValueChange }: OptionTypeProps) {
    return (
    <View style={{ flexDirection: 'row',justifyContent: 'center'}}>
      <RadioButton.Group 
        onValueChange={onValueChange} 
        value={value}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <RadioButton.Item label="Sistema" value="S"
          labelStyle={ {fontSize:15, fontWeight:'bold'} }
          style={styles.radioButton} 

          />
          <RadioButton.Item label="Posição" value="P" 
          labelStyle={ {fontSize:15, fontWeight:'bold'} }
          style={styles.radioButton} 
          />
          <RadioButton.Item 
          label="Ativo" 
          value="A" 
          labelStyle={ {fontSize:15, fontWeight:'bold'} }
          />
        </View>
      </RadioButton.Group>
    </View>
    )
}

const styles = StyleSheet.create({
    radioButton:{
      flexDirection: 'row',
      alignItems: 'center',
      marginHorizontal: 10,
    }
})