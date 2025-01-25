import * as SQLite from 'expo-sqlite';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import migrations from './drizzle/migrations'
import { View, Text, ActivityIndicator } from 'react-native';

import { Home } from './src/app/Home';

const DATABASE_NAME = 'db.db';
const expoDB = SQLite.openDatabaseSync(DATABASE_NAME);
const db = drizzle(expoDB);

export default function App() {
  const { success, error } = useMigrations(db, migrations);

  if (error) {
    return (
      <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
        <Text>{error.message}</Text>
      </View>
    )
  }

  if (!success) {
    return ( <ActivityIndicator 
      style={{flex: 1, justifyContent: 'center', alignItems: 'center'}} 
    /> 
    ) 
  }

  return (
    <SQLite.SQLiteProvider databaseName={DATABASE_NAME}>
      <Home />
    </SQLite.SQLiteProvider>
  );
}




