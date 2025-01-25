import { useState, useEffect } from "react";
import { View, TextInput, Button, FlatList, Pressable, Text, Alert } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as structureSchema from "../db/schemas/structureSchema";
import { like, eq } from "drizzle-orm";

type Data = {
  id: number
  structureDescription: string
  typeStructure: string
  parentId: number
  parentType: string
}

export function Home() {
  const [structureDescription, setStructureDescription] = useState("");
  const [typeStructure, setTypeStructure] = useState("");
  const [parentId, setParentId] = useState(0)
  const [parentType, setParentType] = useState("")
  const [search, setSearch] = useState("");
  const [data, setData] = useState<Data[]>([]);

  const database = useSQLiteContext();
  const db = drizzle(database, { schema: structureSchema });

  async function fetchStructure() {
    try {
      const response = await db.query.structure.findMany({
        where: like(structureSchema.structure.structureDescription, `%${search}%`)
      });
      setData(response)
    } catch (error) {
      console.log(error)
    }
  }

  async function add(){
    try {
      const response = await db.insert(structureSchema.structure).values({
        structureDescription,
        typeStructure,
      }
    )

    setStructureDescription("");
    setTypeStructure("");
    await fetchStructure();
    } catch (error) {
      console.log(error)
    }
  }

  async function remove(id: number){
    try {
      Alert.alert("Remover", "Deseja remover esta estrutura?", [
        {text: "Cancelar", style: "cancel"},
        {text: "Remover", onPress: async () => {
          await db
            .delete(structureSchema.structure)
            .where(eq(structureSchema.structure.id, id))
            await fetchStructure();
          }  
        }
      ])
    } catch (error) {
      console.log(error)
    }
  }

  async function update(id: number) {
    try {
      const response = await db
        .update(structureSchema.structure)
        .set({
          structureDescription,
          typeStructure
        })
        .where(eq(structureSchema.structure.id, id))
      await fetchStructure();
    } catch (error) {
      console.log(error)
    }
  }

  async function show(id: number){
    try {
      const structure = await db.query.structure.findFirst({
        where: eq(structureSchema.structure.id, id)
      })
    } catch (error) {
      console.log(error)
    }
  }

  useEffect(() => {
    fetchStructure();
  }, [search]);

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

      {/* <TextInput placeholder="Parente ID" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChange={setParentId}
      value={parentId} 
      /> */}

      {/* <TextInput placeholder="Parente Tipo" style={{
        borderRadius: 10,
        height: 54,
        borderWidth: 1, 
        borderColor: "#999",
        paddingHorizontal: 16,
      }}
      onChangeText={setParentType}
      value={parentType} 
      /> */}

      <Button title="Salvar" onPress={add} />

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
          <Pressable 
            style={{ padding: 16, borderWidth: 1, borderRadius: 10, backgroundColor: "#ccc"}}
            onLongPress={() => update(item.id)}
          >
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