// ResultsScreen.js
import React from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

export default function ResultsScreen({ results, goBack }) {
  // results é esperado como array de objetos { pergunta, acertou: boolean, correta }
  const lista = results || [];

  const acertos = lista.filter((r) => r.acertou).length;
  const total = lista.length;
  const percentual = total ? Math.round((acertos / total) * 100) : 0;

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <TouchableOpacity onPress={goBack}>
        <Text style={{ color: "#9ca3af" }}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Resumo do Quiz</Text>

      <Text style={{ color: "#fff", marginBottom: 12 }}>
        Acertos: {acertos} / {total} ({percentual}%)
      </Text>

      {total === 0 ? (
        <Text style={{ color: "#fff" }}>Nenhuma pergunta respondida</Text>
      ) : (
        <FlatList
          data={lista}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }) =>
            item ? (
              <View style={styles.item}>
                <Text style={{ color: "#fff" }}>{item.pergunta}</Text>
                <Text style={{ color: item.acertou ? "#4ade80" : "#f87171" }}>
                  {item.acertou
                    ? "Acertou"
                    : `Errou (Correta: ${item.correta})`}
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, color: "#fff", marginTop: 8, marginBottom: 12 },
  item: {
    padding: 10,
    marginTop: 8,
    backgroundColor: "#0f172a",
    borderRadius: 6,
  },
});
