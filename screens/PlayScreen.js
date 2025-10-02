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
import { listarTemas, buscarPerguntasPorTema } from "../database";
import ResultsScreen from "./ResultScreen"; // ajuste o caminho se necessário

export default function PlayScreen({ db, goBack }) {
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
    // Limpa quantidade se for maior que o máximo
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
      // Embaralha e limita à quantidade desejada
      lista = lista.sort(() => Math.random() - 0.5).slice(0, qtd);
      // MONTA O ARRAY DE ALTERNATIVAS CORRETAMENTE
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
    // Avança para próxima pergunta ou finaliza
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
    <View style={{ flex: 1, padding: 16 }}>
      <TouchableOpacity onPress={goBack}>
        <Text style={{ color: "#9ca3af" }}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Jogar Quiz</Text>

      {!quizIniciado && (
        <>
          <Text style={{ color: "#fff", marginTop: 8 }}>Tema</Text>
          {temas === null ? (
            <Text style={{ color: "#fff", marginTop: 8 }}>
              Carregando temas...
            </Text>
          ) : temas.length === 0 ? (
            <Text style={{ color: "#fff", marginTop: 8 }}>
              Nenhum tema disponível
            </Text>
          ) : (
            temas.map((t) =>
              t ? (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => setTemaId(t.id)}
                  style={{
                    padding: 8,
                    backgroundColor: temaId === t.id ? "#166534" : "#062023",
                    marginTop: 8,
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ color: "#fff" }}>
                    {t.nome} ({t.quantidade ?? 0})
                  </Text>
                </TouchableOpacity>
              ) : null
            )
          )}

          <TextInput
            placeholder="Quantidade de perguntas"
            value={quantidade}
            onChangeText={(txt) => {
              // Só permite números e não deixa passar do máximo
              const num = txt.replace(/[^0-9]/g, "");
              if (maxPerguntas && parseInt(num) > maxPerguntas) {
                setQuantidade(maxPerguntas.toString());
              } else {
                setQuantidade(num);
              }
            }}
            keyboardType="numeric"
            style={{
              backgroundColor: "#061320",
              color: "#fff",
              padding: 10,
              borderRadius: 6,
              marginTop: 10,
            }}
            editable={!!temaId}
          />
          {temaId && (
            <Text style={{ color: "#9ca3af", marginTop: 2, fontSize: 12 }}>
              Máximo: {maxPerguntas}
            </Text>
          )}

          <TouchableOpacity
            onPress={iniciarQuiz}
            style={{
              backgroundColor: "#1e40af",
              padding: 12,
              borderRadius: 8,
              marginTop: 12,
              opacity: !temaId || !quantidade ? 0.5 : 1,
            }}
            disabled={!temaId || !quantidade}
          >
            <Text style={{ color: "#fff", textAlign: "center" }}>
              Iniciar Quiz
            </Text>
          </TouchableOpacity>
        </>
      )}

      {quizIniciado && perguntas && perguntas.length > 0 && (
        <>
          <View
            style={{
              padding: 10,
              marginTop: 8,
              backgroundColor: "#021627",
              borderRadius: 6,
            }}
          >
            <Text style={{ color: "#fff", marginBottom: 8 }}>
              Pergunta {indicePergunta + 1} de {perguntas.length}
            </Text>
            <Text style={{ color: "#fff", fontWeight: "bold" }}>
              {perguntas[indicePergunta].enunciado}
            </Text>
            {perguntas[indicePergunta].alternativas.map((alt, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => responder(i)}
                style={{
                  padding: 10,
                  marginTop: 8,
                  backgroundColor:
                    respostas[indicePergunta] === i ? "#166534" : "#062023",
                  borderRadius: 4,
                }}
                disabled={typeof respostas[indicePergunta] !== "undefined"}
              >
                <Text style={{ color: "#fff" }}>
                  {String.fromCharCode(65 + i)}. {alt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            onPress={finalizarQuiz}
            style={{
              backgroundColor: "#166534",
              padding: 12,
              borderRadius: 8,
              marginTop: 12,
            }}
          >
            <Text style={{ color: "#fff", textAlign: "center" }}>
              Finalizar Quiz
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, color: "#fff", marginTop: 8, marginBottom: 12 },
});
