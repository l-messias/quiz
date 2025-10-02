// ResultsScreen.js
import React from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialIcons";
import { COLORS } from "../theme";

export default function ResultsScreen({ results, goBack }) {
  // results é esperado como array de objetos { pergunta, acertou: boolean, correta }
  const lista = results || [];

  const acertos = lista.filter((r) => r.acertou).length;
  const total = lista.length;
  const percentual = total ? Math.round((acertos / total) * 100) : 0;

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity onPress={goBack} style={styles.backBt}>
        <Icon name="arrow-back" size={24} color={COLORS.buttonText} />
        <Text style={styles.btText}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Resumo do Quiz</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryText}>
          Acertos:{" "}
          <Text style={{ color: COLORS.buttonSuccess, fontWeight: "bold" }}>
            {acertos}
          </Text>{" "}
          / {total} (
          <Text style={{ color: COLORS.buttonPrimary, fontWeight: "bold" }}>
            {percentual}%
          </Text>
          )
        </Text>
      </View>

      {total === 0 ? (
        <Text style={styles.loadingText}>Nenhuma pergunta respondida</Text>
      ) : (
        <FlatList
          data={lista}
          keyExtractor={(item, index) => index.toString()}
          renderItem={({ item }) =>
            item ? (
              <View style={styles.item}>
                <Text style={styles.itemTitle}>{item.pergunta}</Text>
                <Text
                  style={[
                    styles.resultText,
                    {
                      color: item.acertou
                        ? COLORS.buttonSuccess
                        : COLORS.buttonDanger,
                    },
                  ]}
                >
                  {item.acertou ? (
                    <>
                      <Icon
                        name="check-circle"
                        size={18}
                        color={COLORS.buttonSuccess}
                      />{" "}
                      Acertou
                    </>
                  ) : (
                    <>
                      <Icon
                        name="cancel"
                        size={18}
                        color={COLORS.buttonDanger}
                      />{" "}
                      Errou
                      <Text style={styles.corretaText}>
                        {"  "}Correta: {item.correta}
                      </Text>
                    </>
                  )}
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 16,
  },
  backBt: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    gap: 6,
  },
  title: {
    fontSize: 40,
    fontFamily: "BebasNeue_400Regular",
    color: COLORS.buttonText,
    textAlign: "center",
    marginBottom: 32,
    marginTop: 16,
    lineHeight: 44,
  },
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 10,
    padding: 18,
    marginBottom: 18,
    alignItems: "center",
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryText: {
    color: COLORS.itemText,
    fontSize: 18,
    fontWeight: "bold",
  },
  loadingText: {
    color: COLORS.itemSubText,
    marginTop: 8,
    textAlign: "center",
  },
  item: {
    backgroundColor: COLORS.itemBg,
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  itemTitle: {
    color: COLORS.itemText,
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 6,
  },
  resultText: {
    fontSize: 15,
    fontWeight: "bold",
    alignItems: "center",
    flexDirection: "row",
  },
  corretaText: {
    color: COLORS.buttonPrimary,
    fontWeight: "bold",
    fontSize: 15,
  },
  btText: {
    color: COLORS.buttonText,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 16,
    marginLeft: 6,
  },
});
