import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  FlatList,
} from "react-native";
import { Picker } from "@react-native-picker/picker"; // não use Picker do react-native
import { listarTemas, listarPerguntas, inserirPergunta } from "../database";

export default function QuestionsScreen({ db, goBack }) {
  const [temas, setTemas] = useState(null); // null indica que ainda não carregou
  const [perguntas, setPerguntas] = useState(null);
  const [enunciado, setEnunciado] = useState("");
  const [alternativas, setAlternativas] = useState(["", "", "", ""]);
  const [correta, setCorreta] = useState(0);
  const [temaId, setTemaId] = useState(null);

  useEffect(() => {
    if (!db) return;
    (async () => {
      try {
        const t = await listarTemas(db);
        setTemas(t || []);
        const p = await listarPerguntas(db);
        setPerguntas(p || []);
      } catch (e) {
        setTemas([]);
        setPerguntas([]);
      }
    })();
  }, [db]);

  const salvar = async () => {
    if (!temaId) {
      Alert.alert("Erro", "Selecione um tema");
      return;
    }
    if (!enunciado.trim()) {
      Alert.alert("Erro", "Enunciado obrigatório");
      return;
    }
    if (alternativas.some((a) => !a.trim())) {
      Alert.alert("Erro", "Preencha as 4 alternativas");
      return;
    }
    if (correta < 0 || correta > 3) {
      Alert.alert("Erro", "Índice da correta inválido");
      return;
    }
    try {
      await inserirPergunta(db, { enunciado, temaId, alternativas, correta });
      const p = await listarPerguntas(db);
      setPerguntas(p || []);
      setEnunciado("");
      setAlternativas(["", "", "", ""]);
      setCorreta(0);
    } catch (e) {
      Alert.alert("Erro", "Não foi possível salvar a pergunta");
    }
  };

  return (
    <View style={{ flex: 1, padding: 16 }}>
      <TouchableOpacity onPress={goBack}>
        <Text style={{ color: "#9ca3af" }}>Voltar</Text>
      </TouchableOpacity>

      <Text style={{ fontSize: 20, color: "#fff", marginTop: 8 }}>
        Perguntas
      </Text>

      <Text style={{ color: "#fff", marginTop: 8 }}>Tema</Text>

      {temas === null ? (
        <Text style={{ color: "#fff", marginTop: 8 }}>Carregando temas...</Text>
      ) : (
        <Picker selectedValue={temaId} onValueChange={(v) => setTemaId(v)}>
          <Picker.Item label="-- selecione --" value={null} />
          {temas.map((t) =>
            t ? (
              <Picker.Item
                key={t.id}
                label={`${t.nome} (${t.quantidade ?? 0})`}
                value={t.id}
              />
            ) : null
          )}
        </Picker>
      )}

      <TextInput
        placeholder="Enunciado"
        value={enunciado}
        onChangeText={setEnunciado}
        style={{
          backgroundColor: "#061320",
          color: "#fff",
          padding: 10,
          borderRadius: 6,
          marginTop: 10,
        }}
      />

      {Array.from({ length: 4 }).map((_, i) => (
        <TextInput
          key={i}
          placeholder={`Alternativa ${i + 1}`}
          value={alternativas[i]}
          onChangeText={(text) => {
            const arr = [...alternativas];
            arr[i] = text;
            setAlternativas(arr);
          }}
          style={{
            backgroundColor: "#061320",
            color: "#fff",
            padding: 10,
            borderRadius: 6,
            marginTop: 8,
          }}
        />
      ))}

      <Text style={{ color: "#fff", marginTop: 8 }}>
        Índice da correta (0-3)
      </Text>
      <TextInput
        value={String(correta)}
        keyboardType="numeric"
        onChangeText={(t) => setCorreta(Number(t) || 0)}
        style={{
          backgroundColor: "#061320",
          color: "#fff",
          padding: 10,
          borderRadius: 6,
          marginTop: 8,
        }}
      />

      <TouchableOpacity
        onPress={salvar}
        style={{
          backgroundColor: "#1e40af",
          padding: 12,
          borderRadius: 8,
          marginTop: 12,
        }}
      >
        <Text style={{ color: "#fff", textAlign: "center" }}>
          Salvar Pergunta
        </Text>
      </TouchableOpacity>

      <Text style={{ color: "#fff", marginTop: 18 }}>
        Perguntas cadastradas:
      </Text>

      {perguntas === null ? (
        <Text style={{ color: "#fff", marginTop: 8 }}>
          Carregando perguntas...
        </Text>
      ) : perguntas.length === 0 ? (
        <Text style={{ color: "#fff", marginTop: 8 }}>
          Nenhuma pergunta cadastrada
        </Text>
      ) : (
        <FlatList
          data={perguntas}
          keyExtractor={(i) => i.id?.toString() || Math.random().toString()}
          renderItem={({ item }) =>
            item ? (
              <View
                style={{
                  padding: 8,
                  backgroundColor: "#021627",
                  marginTop: 8,
                  borderRadius: 6,
                }}
              >
                <Text style={{ color: "#fff" }}>{item.enunciado}</Text>
                <Text style={{ color: "#9ca3af" }}>
                  Tema: {item.tema ?? "Desconhecido"}
                </Text>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}
