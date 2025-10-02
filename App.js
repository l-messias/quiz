import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { openDatabase } from "./database";
import ThemesScreen from "./screens/ThemesScreen";
import QuestionsScreen from "./screens/QuestionsScreen";
import PlayScreen from "./screens/PlayScreen";
import ResultScreen from "./screens/ResultScreen";
import {
  useFonts,
  Roboto_400Regular,
  Roboto_700Bold,
} from "@expo-google-fonts/roboto";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
export default function App() {
  const [db, setDb] = useState(null);
  const [route, setRoute] = useState("home");
  const [routeParams, setRouteParams] = useState(null);

  useEffect(() => {
    (async () => {
      const d = await openDatabase();
      setDb(d);
    })();
  }, []);

  const nav = (to, params) => {
    setRouteParams(params || null);
    setRoute(to);
  };

  const [fontsLoaded] = useFonts({
    Roboto_400Regular,
    Roboto_700Bold,
    BebasNeue_400Regular,
  });

  if (!fontsLoaded) {
    return null; // ou um splash/loading
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        {!db ? (
          <Text style={styles.title}>...</Text>
        ) : route === "home" ? (
          <View style={{ padding: 20 }}>
            <Text style={styles.title}>SUPER QUIZZ GIGA ÉPICO</Text>
            <TouchableOpacity style={styles.button} onPress={() => nav("play")}>
              <Text style={styles.btText}>Novo Jogo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={() => nav("themes")}
            >
              <Text style={styles.btText}>Gerenciar Temas & Perguntas</Text>
            </TouchableOpacity>
          </View>
        ) : route === "themes" ? (
          <ThemesScreen db={db} goBack={() => nav("home")} />
        ) : route === "questions" ? (
          <QuestionsScreen db={db} goBack={() => nav("home")} />
        ) : route === "play" ? (
          <PlayScreen
            db={db}
            goBack={() => nav("home")}
            showResult={(res) => nav("result", res)}
          />
        ) : route === "result" ? (
          <ResultScreen {...routeParams} goBack={() => nav("home")} />
        ) : null}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f29142ff",
    fontFamily: "Roboto_400Regular",
  },
  title: {
    fontSize: 92,
    fontFamily: "BebasNeue_400Regular",
    color: "#fff",
    textAlign: "center",
    marginBottom: 48,
    marginTop: 80,
    lineHeight: 92,
  },
  button: {
    backgroundColor: "#2d2d2dff",
    padding: 14,
    borderRadius: 8,
    marginBottom: 12,
  },
  btText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "700",
    fontSize: 20,
  },
});
