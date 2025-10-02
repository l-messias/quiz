// PlayScreen.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Alert,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialIcons";
import { useFonts, BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";
import { Roboto_400Regular, Roboto_700Bold } from "@expo-google-fonts/roboto";
import { listarTemas, buscarPerguntasPorTema } from "../database";
import ResultsScreen from "./ResultScreen";
import { COLORS } from "../theme";

export default function PlayScreen({ db, goBack }) {
  const [fontsLoaded] = useFonts({
    BebasNeue_400Regular,
    Roboto_400Regular,
    Roboto_700Bold,
  });

  const [temas, setTemas] = useState(null);
  const [temaId, setTemaId] = useState(null);
  const [quantidade, setQuantidade] = useState("");
  const [perguntas, setPerguntas] = useState(null);
  const [respostas, setRespostas] = useState({});
  const [quizIniciado, setQuizIniciado] = useState(false);
  const [indicePergunta, setIndicePergunta] = useState(0);
  const [maxPerguntas, setMaxPerguntas] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [resultados, setResultados] = useState([]);

  useEffect(() => {
    if (!db) return;
    (async () => {
      try {
        const t = await listarTemas(db);
        setTemas(t || []);
      } catch (e) {
        setTemas([]);
      }
    })();
  }, [db]);

  // Atualiza o máximo de perguntas ao selecionar tema
  useEffect(() => {
    if (!temaId || !temas) {
      setMaxPerguntas(0);
      return;
    }
    const tema = temas.find((t) => t.id === temaId);
    setMaxPerguntas(tema?.quantidade ?? 0);
    if (quantidade && parseInt(quantidade) > (tema?.quantidade ?? 0)) {
      setQuantidade((tema?.quantidade ?? 0).toString());
    }
  }, [temaId, temas]);

  const iniciarQuiz = async () => {
    if (!temaId) {
      Alert.alert("Erro", "Selecione um tema");
      return;
    }
    const qtd = parseInt(quantidade);
    if (isNaN(qtd) || qtd <= 0) {
      Alert.alert("Erro", "Quantidade inválida");
      return;
    }
    if (qtd > maxPerguntas) {
      Alert.alert("Erro", `Só há ${maxPerguntas} perguntas nesse tema`);
      return;
    }
    try {
      let lista = await buscarPerguntasPorTema(db, temaId);
      if (!lista || lista.length === 0) {
        Alert.alert("Erro", "Não há perguntas suficientes para esse tema");
        return;
      }
      lista = lista.sort(() => Math.random() - 0.5).slice(0, qtd);
      lista = lista.map((p) => ({
        ...p,
        alternativas: [
          p.alternativa0,
          p.alternativa1,
          p.alternativa2,
          p.alternativa3,
        ],
      }));
      setPerguntas(lista);
      setRespostas({});
      setQuizIniciado(true);
      setIndicePergunta(0);
      setShowResults(false);
    } catch (e) {
      Alert.alert("Erro", "Não foi possível carregar as perguntas");
    }
  };

  const responder = (alternativa) => {
    setRespostas((prev) => ({
      ...prev,
      [indicePergunta]: alternativa,
    }));
    if (indicePergunta < perguntas.length - 1) {
      setTimeout(() => setIndicePergunta(indicePergunta + 1), 200);
    } else {
      setTimeout(finalizarQuiz, 300);
    }
  };

  const finalizarQuiz = () => {
    const resultados = perguntas.map((p, idx) => ({
      pergunta: p.enunciado,
      acertou: respostas[idx] === p.correta,
      correta: `${String.fromCharCode(65 + p.correta)}. ${
        p.alternativas[p.correta]
      }`,
    }));
    setResultados(resultados);
    setShowResults(true);
    setQuizIniciado(false);
    setPerguntas(null);
    setRespostas({});
    setQuantidade("");
    setTemaId(null);
    setIndicePergunta(0);
  };

  if (!fontsLoaded) {
    return null;
  }

  if (showResults) {
    return (
      <ResultsScreen
        results={resultados}
        goBack={() => {
          setShowResults(false);
          setResultados([]);
        }}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity onPress={goBack} style={styles.backBt}>
        <Icon name="arrow-back" size={24} color={COLORS.buttonText} />
        <Text style={styles.btText}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Jogar Quiz</Text>

      {!quizIniciado && (
        <>
          <Text style={styles.label}>Tema</Text>
          {temas === null ? (
            <Text style={styles.loadingText}>Carregando temas...</Text>
          ) : temas.length === 0 ? (
            <Text style={styles.loadingText}>Nenhum tema disponível</Text>
          ) : (
            temas.map((t) =>
              t ? (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setTemaId(t.id)}
                  style={[
                    styles.temaBt,
                    temaId === t.id && styles.temaBtSelected,
                  ]}
                >
                  <Text style={styles.temaBtText}>{t.nome}</Text>
                  <Text style={styles.temaQtd}>
                    Qtd. Perguntas: {t.quantidade ?? 0}
                  </Text>
                </TouchableOpacity>
              ) : null
            )
          )}

          <TextInput
            placeholder="Quantidade de perguntas"
            value={quantidade}
            onChangeText={(txt) => {
              const num = txt.replace(/[^0-9]/g, "");
              if (maxPerguntas && parseInt(num) > maxPerguntas) {
                setQuantidade(maxPerguntas.toString());
              } else {
                setQuantidade(num);
              }
            }}
            keyboardType="numeric"
            style={styles.input}
            placeholderTextColor={COLORS.itemSubText}
            editable={!!temaId}
          />
          {temaId && <Text style={styles.maxText}>Máximo: {maxPerguntas}</Text>}

          <TouchableOpacity
            onPress={iniciarQuiz}
            style={[
              styles.button,
              styles.buttonPrimary,
              { opacity: !temaId || !quantidade ? 0.5 : 1 },
            ]}
            disabled={!temaId || !quantidade}
          >
            <Icon name="play-arrow" size={22} color={COLORS.buttonText} />
            <Text style={styles.btText}>Iniciar Quiz</Text>
          </TouchableOpacity>
        </>
      )}

      {quizIniciado && perguntas && perguntas.length > 0 && (
        <>
          <View style={styles.quizCard}>
            <Text style={styles.quizProgress}>
              Pergunta {indicePergunta + 1} de {perguntas.length}
            </Text>
            <Text style={styles.quizEnunciado}>
              {perguntas[indicePergunta].enunciado}
            </Text>
            {perguntas[indicePergunta].alternativas.map((alt, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => responder(i)}
                style={[
                  styles.altBt,
                  respostas[indicePergunta] === i && styles.altBtSelected,
                ]}
                disabled={typeof respostas[indicePergunta] !== "undefined"}
              >
                <Text style={styles.altBtText}>
                  {String.fromCharCode(65 + i)}. {alt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={finalizarQuiz}
            style={[styles.button, styles.buttonSuccess]}
          >
            <Icon name="check" size={22} color={COLORS.buttonText} />
            <Text style={styles.btText}>Finalizar Quiz</Text>
          </TouchableOpacity>
        </>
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
  label: {
    color: COLORS.itemText,
    fontWeight: "bold",
    fontSize: 18,
    marginTop: 8,
    marginBottom: 4,
    fontFamily: "Roboto_700Bold",
  },
  loadingText: {
    color: COLORS.itemSubText,
    marginTop: 8,
    textAlign: "center",
    fontFamily: "Roboto_400Regular",
  },
  temaBt: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    backgroundColor: COLORS.itemBg,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  temaBtSelected: {
    backgroundColor: COLORS.buttonSuccess,
    borderColor: COLORS.buttonSuccess,
  },
  temaBtText: {
    color: COLORS.itemText,
    fontSize: 18,
    fontWeight: "bold",
    flex: 1,
    fontFamily: "Roboto_700Bold",
  },
  temaQtd: {
    color: COLORS.itemSubText,
    fontSize: 14,
    marginLeft: 8,
    fontFamily: "Roboto_400Regular",
  },
  input: {
    backgroundColor: COLORS.inputBg,
    color: COLORS.inputText,
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    fontFamily: "Roboto_400Regular",
  },
  maxText: {
    color: COLORS.itemSubText,
    marginTop: 2,
    fontSize: 12,
    marginBottom: 8,
    fontFamily: "Roboto_400Regular",
  },
  button: {
    backgroundColor: COLORS.button,
    padding: 14,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
    marginTop: 12,
  },
  buttonPrimary: { backgroundColor: COLORS.buttonPrimary },
  buttonSuccess: { backgroundColor: COLORS.buttonSuccess },
  btText: {
    color: COLORS.buttonText,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 18,
    marginLeft: 6,
    fontFamily: "Roboto_700Bold",
  },
  quizCard: {
    backgroundColor: COLORS.card,
    borderRadius: 10,
    padding: 18,
    marginBottom: 18,
    marginTop: 8,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  quizProgress: {
    color: COLORS.itemSubText,
    marginBottom: 8,
    fontSize: 15,
    fontFamily: "Roboto_400Regular",
  },
  quizEnunciado: {
    color: COLORS.itemText,
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 10,
    fontFamily: "Roboto_700Bold",
  },
  altBt: {
    padding: 12,
    marginTop: 8,
    backgroundColor: COLORS.inputBg,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  altBtSelected: {
    backgroundColor: COLORS.buttonSuccess,
    borderColor: COLORS.buttonSuccess,
  },
  altBtText: {
    color: COLORS.itemText,
    fontSize: 16,
    fontFamily: "Roboto_400Regular",
  },
});
