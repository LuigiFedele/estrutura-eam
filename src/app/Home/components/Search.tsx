import { TextInputProps, TextInput } from 'react-native';
import colors from '../../../styles/colors';

interface SearchProps {
  value: string;
  onValueChange: (value: string) => void;
}

export function Search({ value, onValueChange }: SearchProps) {
  return (
    <TextInput
      style={{
        borderWidth: 1,
        borderRadius: 5,
        borderColor:  colors.color6,
        backgroundColor: colors.color1,
        color: colors.color6,
        height: 40,
      }}
      placeholder='Pesquisar'
      value={value}
      onChangeText={onValueChange}
    />
    );
  }
