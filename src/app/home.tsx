import { useState } from "react";
import { View, TextInput, Button, FlatList, Pressable, Text } from "react-native";

type Data = {
  id: number
  structureDescription: string
  typeStructure: string
  parent_id: number
  parent_type: string
}

export function Home() {
  const [structureDescription, setStructureDescription] = useState("");
  const [typeStructure, setTypeStructure] = useState("");
  const [parent_id, setParent_id] = useState(0)
  const [parent_type, setParent_type] = useState("")
  const [search, setSearch] = useState("");

  const [data, setData] = useState<Data[]>([]);

  return (
    <View style={{ flex: 1, padding: 32 ,gap: 16}}>
      <TextInput placeholder="Estrutura" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChangeText={setStructureDescription}
      value={structureDescription} 
      />

      <TextInput placeholder="Tipo" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChangeText={setTypeStructure}
      value={typeStructure} 
      />

      <TextInput placeholder="Parente ID" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChange={setParent_id}
      value={parent_id} 
      />

      <TextInput placeholder="Parente Tipo" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChangeText={setParent_type}
      value={parent_type} 
      />

      <Button title="Salvar" />

      <TextInput placeholder="Pesquisar" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChangeText={setSearch}
      value={search} 
      />

      <FlatList
        data={data}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <Pressable style={{ padding: 16, borderWidth: 1, borderRadius: 10, backgroundColor: "#ccc"}}>
            <Text>{item.structureDescription}</Text>
          </Pressable>
        )}
        ListEmptyComponent={() => (
          <Text>Não há dados</Text>
        )}
      />
    </View>
  )
}