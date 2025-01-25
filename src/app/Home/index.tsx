import { useState, useEffect } from "react";
import { View, FlatList, Text, Alert, Pressable } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as structureSchema from "../../db/schemas/structureSchema";
import { like, eq } from "drizzle-orm";

import { JoyStickController } from "./components/Joystick";
import { Input } from "./components/Input";
import { OptionType } from "./components/OptionType";
import { Buttons } from "./components/Buttons";
import { Search } from "./components/Search";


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
  const [activeId, setActiveId] = useState(0);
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

  function navigateStructure(direction: "up" | "down") {
    if (data.length === 0) return;
  
    const currentIndex = data.findIndex((item) => item.id === activeId);
  
    let newIndex = currentIndex;
    if (direction === "up") {
      newIndex = currentIndex > 0 ? currentIndex - 1 : data.length - 1;
    } else if (direction === "down") {
      newIndex = currentIndex < data.length - 1 ? currentIndex + 1 : 0;
    }
  
    const newActiveItem = data[newIndex];
    if (newActiveItem) {
      setActiveId(newActiveItem.id);
      setStructureDescription(newActiveItem.structureDescription);
      setTypeStructure(newActiveItem.typeStructure);
    }
  }
  
  return (
    <View style={{ flex: 1}}>
      <View style={{ flex: 1, padding: 32 ,gap: 16 }}>
        <FlatList
          data={data}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <Pressable
              style={{
                padding: 10,
                borderRadius: 10,
                borderWidth: 1,
                marginTop: 10,
                backgroundColor: activeId === item.id ? "#d1e7dd" : "#fff",
                borderColor: activeId === item.id ? "#0f5132" : "#ced4da",
              }}
              onPress={() =>  {
                //entra na estrutura e mostra os filhos
                setActiveId(item.id);
                setStructureDescription(item.structureDescription);
                setTypeStructure(item.typeStructure);
              }}
              onLongPress={() => {
                //ativa o modo de edição para movimentar a estrutura dai depois
                //que eu movimentei aperto para salvar e assim volta ao modo normal
                setActiveId(item.id);
              }}
            >
              <Text>{item.typeStructure} - {item.structureDescription}</Text>
            </Pressable>
          )}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<Text>Nenhuma estrutura encontrada.</Text>}
        />
      </View>

      <View style={{ flex: 0.22, padding: 10, gap: 16, backgroundColor: '#f8f9fa', borderTopWidth: 0.5 }}>
        <View style={{ flexDirection: "row" , gap:25 }}>
          <View style={{  flex: 1 }}>
            <Search 
              onValueChange={setSearch}
              value={search}
            />
          </View>
          
          <View style={{ alignSelf: 'flex-end'}}>
            <Buttons
              onPressAdd= {add}
              onPressSave= {() => update(activeId)}
              onPressDelete= {() => remove(activeId)}
            />
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 20 }}>
          <View>
            <JoyStickController
              // onPressRight:{() => navigateStructure("right")}
              // onPressLeft:{() => navigateStructure("left")}
              onPressUp= {() => navigateStructure("up")}
              onPressDown= {() => navigateStructure("down")}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Input
              value={structureDescription}
              onValueChange={setStructureDescription}
            />

            <OptionType 
              value={typeStructure}
              onValueChange={setTypeStructure}
            />
          </View>
        </View>
      </View>
    </View>
  )
}

