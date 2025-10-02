import { Platform, PermissionsAndroid } from "react-native";
// ThemesScreen.js
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  StyleSheet,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { listarTemas, inserirTema } from "../database";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import {
  useFonts,
  Roboto_400Regular,
  Roboto_700Bold,
} from "@expo-google-fonts/roboto";
import { BebasNeue_400Regular } from "@expo-google-fonts/bebas-neue";

const CORES = {
  background: "#0b1220",
  modalBg: "#0b1220",
  modalOverlay: "rgba(0,0,0,0.5)",
  inputBg: "#0b1220",
  inputText: "#fff",
  button: "#2d2d2dff",
  buttonText: "#fff",
  buttonDanger: "#b91c1c",
  buttonPrimary: "#1e40af",
  buttonSuccess: "#166534",
  itemBg: "#062023",
  itemText: "#fff",
  itemSubText: "#9ca3af",
  border: "#062023",
};

// Modal para adicionar ou editar tema
function TemaModal({ visible, onSalvar, onClose, tema }) {
  const [nome, setNome] = useState(tema?.nome || "");

  useEffect(() => {
    setNome(tema?.nome || "");
  }, [tema, visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            backgroundColor: "#0b1220",
            padding: 20,
            borderRadius: 10,
            width: "85%",
          }}
        >
          <Text style={styles.title}>
            {tema ? "Editar Tema" : "Adicionar novo tema"}
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Nome do tema"
            value={nome}
            onChangeText={setNome}
          />
          <View style={{ flexDirection: "row", marginTop: 12 }}>
            <TouchableOpacity
              style={[styles.button, { flex: 1, marginRight: 8 }]}
              onPress={() => {
                if (!nome.trim()) {
                  Alert.alert("Erro", "Nome do tema é obrigatório");
                  return;
                }
                onSalvar(nome.trim());
              }}
            >
              <Text style={styles.btText}>Salvar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, { flex: 1, backgroundColor: "#b91c1c" }]}
              onPress={onClose}
            >
              <Text style={styles.btText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Modal para adicionar/editar pergunta
function PerguntaModal({ visible, onSalvar, onClose, pergunta }) {
  const [enunciado, setEnunciado] = useState(pergunta?.enunciado || "");
  const [alternativas, setAlternativas] = useState(
    pergunta
      ? [
          pergunta.alternativa0,
          pergunta.alternativa1,
          pergunta.alternativa2,
          pergunta.alternativa3,
        ]
      : ["", "", "", ""]
  );
  const [correta, setCorreta] = useState(
    typeof pergunta?.correta === "number" ? pergunta.correta : 0
  );

  useEffect(() => {
    setEnunciado(pergunta?.enunciado || "");
    setAlternativas(
      pergunta
        ? [
            pergunta.alternativa0,
            pergunta.alternativa1,
            pergunta.alternativa2,
            pergunta.alternativa3,
          ]
        : ["", "", "", ""]
    );
    setCorreta(typeof pergunta?.correta === "number" ? pergunta.correta : 0);
  }, [pergunta, visible]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            backgroundColor: "#0b1220",
            padding: 20,
            borderRadius: 10,
            width: "90%",
          }}
        >
          <Text style={styles.title}>
            {pergunta ? "Editar Pergunta" : "Adicionar nova pergunta"}
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Enunciado da pergunta"
            value={enunciado}
            onChangeText={setEnunciado}
          />
          {alternativas.map((alt, i) => (
            <TextInput
              key={i}
              style={styles.input}
              placeholder={`Alternativa ${String.fromCharCode(65 + i)}`}
              value={alt}
              onChangeText={(txt) => {
                const arr = [...alternativas];
                arr[i] = txt;
                setAlternativas(arr);
              }}
            />
          ))}
          <View
            style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}
          >
            <Text style={{ color: "#fff", marginRight: 8 }}>Correta:</Text>
            {[0, 1, 2, 3].map((i) => (
              <TouchableOpacity
                key={i}
                onPress={() => setCorreta(i)}
                style={{
                  backgroundColor: correta === i ? "#166534" : "#062023",
                  padding: 8,
                  borderRadius: 4,
                  marginRight: 6,
                }}
              >
                <Text style={{ color: "#fff" }}>
                  {String.fromCharCode(65 + i)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={{ flexDirection: "row", marginTop: 12 }}>
            <TouchableOpacity
              style={[styles.button, { flex: 1, marginRight: 8 }]}
              onPress={() => {
                if (!enunciado.trim() || alternativas.some((a) => !a.trim())) {
                  Alert.alert("Erro", "Preencha todos os campos");
                  return;
                }
                onSalvar({
                  enunciado,
                  alternativas,
                  correta,
                });
              }}
            >
              <Text style={styles.btText}>Salvar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, { flex: 1, backgroundColor: "#b91c1c" }]}
              onPress={onClose}
            >
              <Text style={styles.btText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Novo componente para gerenciar perguntas de um tema
function PerguntasDoTemaScreen({ db, tema, onClose }) {
  const [perguntas, setPerguntas] = useState(null);
  const [showPerguntaModal, setShowPerguntaModal] = useState(false);
  const [perguntaEditando, setPerguntaEditando] = useState(null);

  useEffect(() => {
    if (!db || !tema) return;
    (async () => {
      const lista = await db.getAllAsync(
        "SELECT * FROM perguntas WHERE temaId = ? ORDER BY id ASC",
        [tema.id]
      );
      setPerguntas(lista || []);
    })();
  }, [db, tema, showPerguntaModal]);

  const salvarPergunta = async (dados) => {
    if (perguntaEditando) {
      await db.runAsync(
        `UPDATE perguntas SET enunciado=?, alternativa0=?, alternativa1=?, alternativa2=?, alternativa3=?, correta=? WHERE id=?`,
        [
          dados.enunciado,
          dados.alternativas[0],
          dados.alternativas[1],
          dados.alternativas[2],
          dados.alternativas[3],
          dados.correta,
          perguntaEditando.id,
        ]
      );
    } else {
      await db.runAsync(
        `INSERT INTO perguntas (enunciado, temaId, alternativa0, alternativa1, alternativa2, alternativa3, correta) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          dados.enunciado,
          tema.id,
          dados.alternativas[0],
          dados.alternativas[1],
          dados.alternativas[2],
          dados.alternativas[3],
          dados.correta,
        ]
      );
    }
    setShowPerguntaModal(false);
    setPerguntaEditando(null);
    const lista = await db.getAllAsync(
      "SELECT * FROM perguntas WHERE temaId = ? ORDER BY id ASC",
      [tema.id]
    );
    setPerguntas(lista || []);
  };

  const apagarPergunta = async (id) => {
    await db.runAsync("DELETE FROM perguntas WHERE id = ?", [id]);
    const lista = await db.getAllAsync(
      "SELECT * FROM perguntas WHERE temaId = ? ORDER BY id ASC",
      [tema.id]
    );
    setPerguntas(lista || []);
  };

  return (
    <Modal visible animationType="slide">
      <View style={{ flex: 1, padding: 16, backgroundColor: "#0b1220" }}>
        <TouchableOpacity onPress={onClose}>
          <Text style={{ color: "#9ca3af" }}>Voltar</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Perguntas do tema: {tema.nome}</Text>
        <TouchableOpacity
          style={[styles.button, { marginBottom: 10 }]}
          onPress={() => {
            setPerguntaEditando(null);
            setShowPerguntaModal(true);
          }}
        >
          <Text style={styles.btText}>Adicionar nova pergunta</Text>
        </TouchableOpacity>
        {perguntas === null ? (
          <Text style={{ color: "#fff", marginTop: 8 }}>Carregando...</Text>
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
                <View style={styles.item}>
                  <Text style={{ color: "#fff" }}>{item.enunciado}</Text>
                  <Text style={{ color: "#9ca3af", fontSize: 12 }}>
                    {["A", "B", "C", "D"]
                      .map(
                        (l, idx) =>
                          `${l}. ${item[`alternativa${idx}`]}${
                            item.correta === idx ? " (correta)" : ""
                          }`
                      )
                      .join("  ")}
                  </Text>
                  <View style={{ flexDirection: "row", marginTop: 6 }}>
                    <TouchableOpacity
                      onPress={() => {
                        setPerguntaEditando(item);
                        setShowPerguntaModal(true);
                      }}
                      style={{
                        backgroundColor: "#1e40af",
                        padding: 6,
                        borderRadius: 4,
                        marginRight: 8,
                      }}
                    >
                      <Text style={{ color: "#fff" }}>Editar</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => apagarPergunta(item.id)}
                      style={{
                        backgroundColor: "#b91c1c",
                        padding: 6,
                        borderRadius: 4,
                        alignSelf: "flex-end",
                      }}
                    >
                      <Text style={{ color: "#fff" }}>Apagar</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : null
            }
          />
        )}
        <PerguntaModal
          visible={showPerguntaModal}
          onSalvar={salvarPergunta}
          onClose={() => {
            setShowPerguntaModal(false);
            setPerguntaEditando(null);
          }}
          pergunta={perguntaEditando}
        />
      </View>
    </Modal>
  );
}

// Novo Modal para importar temas
function ImportarTemaModal({
  visible,
  onImportarArquivo,
  onImportarColecao,
  onClose,
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            backgroundColor: "#0b1220",
            padding: 20,
            borderRadius: 10,
            width: "85%",
          }}
        >
          <Text style={styles.title}>Importar Tema</Text>
          <TouchableOpacity
            style={[styles.button, { marginBottom: 10 }]}
            onPress={onImportarArquivo}
          >
            <Text style={styles.btText}>Escolher arquivo</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, { backgroundColor: "#1e40af" }]}
            onPress={onImportarColecao}
          >
            <Text style={styles.btText}>Importar da coleção de Temas</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: "#b91c1c", marginTop: 10 },
            ]}
            onPress={onClose}
          >
            <Text style={styles.btText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

export default function ThemesScreen({ db, goBack }) {
  const [temas, setTemas] = useState(null);
  const [temaPerguntas, setTemaPerguntas] = useState(null);
  const [showTemaModal, setShowTemaModal] = useState(false);
  const [temaEditando, setTemaEditando] = useState(null);
  const [showImportarModal, setShowImportarModal] = useState(false);

  useEffect(() => {
    if (!db) return;
    (async () => {
      try {
        const lista = await listarTemas(db);
        setTemas(lista || []);
      } catch (e) {
        setTemas([]);
      }
    })();
  }, [db, temaPerguntas, showTemaModal, temaEditando]);

  const salvarTema = async (nome) => {
    if (temaEditando) {
      await db.runAsync("UPDATE temas SET nome = ? WHERE id = ?", [
        nome,
        temaEditando.id,
      ]);
      setTemaEditando(null);
    } else {
      await inserirTema(db, nome);
    }
    setShowTemaModal(false);
    const lista = await listarTemas(db);
    setTemas(lista || []);
  };

  const apagarTema = async (id) => {
    await db.runAsync("DELETE FROM perguntas WHERE temaId = ?", [id]);
    await db.runAsync("DELETE FROM temas WHERE id = ?", [id]);
    const lista = await listarTemas(db);
    setTemas(lista || []);
  };

  // Função para importar tema de um objeto já carregado
  const importarTemaObjeto = async (data) => {
    if (!data.nome || !Array.isArray(data.perguntas)) {
      Alert.alert("Erro", "JSON inválido.");
      return;
    }
    // Verifica se já existe tema com mesmo nome
    const temaExistente = temas?.find((t) => t.nome === data.nome);
    if (temaExistente) {
      return new Promise((resolve) => {
        Alert.alert(
          "Tema já existe",
          `Já existe um tema chamado "${data.nome}". Deseja substituir?`,
          [
            {
              text: "Cancelar",
              style: "cancel",
              onPress: () => resolve(false),
            },
            {
              text: "Substituir",
              style: "destructive",
              onPress: async () => {
                await db.runAsync("DELETE FROM perguntas WHERE temaId = ?", [
                  temaExistente.id,
                ]);
                await db.runAsync("UPDATE temas SET nome = ? WHERE id = ?", [
                  data.nome,
                  temaExistente.id,
                ]);
                for (const p of data.perguntas) {
                  await db.runAsync(
                    `INSERT INTO perguntas (enunciado, temaId, alternativa0, alternativa1, alternativa2, alternativa3, correta) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [
                      p.enunciado,
                      temaExistente.id,
                      p.alternativas[0],
                      p.alternativas[1],
                      p.alternativas[2],
                      p.alternativas[3],
                      p.correta,
                    ]
                  );
                }
                resolve(true);
              },
            },
          ]
        );
      });
    } else {
      await inserirTema(db, data.nome);
      const novoTema = await db.getFirstAsync(
        "SELECT * FROM temas WHERE nome = ?",
        [data.nome]
      );
      for (const p of data.perguntas) {
        await db.runAsync(
          `INSERT INTO perguntas (enunciado, temaId, alternativa0, alternativa1, alternativa2, alternativa3, correta) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            p.enunciado,
            novoTema.id,
            p.alternativas[0],
            p.alternativas[1],
            p.alternativas[2],
            p.alternativas[3],
            p.correta,
          ]
        );
      }
      return true;
    }
  };

  // Importar tema via arquivo
  const importarTemaArquivo = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/json",
        copyToCacheDirectory: true,
      });
      if (result.type !== "success") return;

      const content = await FileSystem.readAsStringAsync(result.uri);
      const data = JSON.parse(content);

      await importarTemaObjeto(data);
      const lista = await listarTemas(db);
      setTemas(lista || []);
      Alert.alert("Importação concluída", "Tema importado com sucesso!");
    } catch (e) {
      Alert.alert("Erro", "Falha ao importar tema.");
    }
    setShowImportarModal(false);
  };

  // Importar todos os temas da pasta temas usando a nova API do FileSystem
  const importarColecaoTemas = async () => {
    // Solicita permissão de leitura no Android
    if (Platform.OS === "android") {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          {
            title: "Permissão para ler arquivos",
            message: "O app precisa acessar arquivos para importar temas.",
            buttonNeutral: "Perguntar depois",
            buttonNegative: "Cancelar",
            buttonPositive: "OK",
          }
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(
            "Permissão negada",
            "Não foi possível acessar os arquivos."
          );
          setShowImportarModal(false);
          return;
        }
      } catch (err) {
        console.warn(err);
        Alert.alert("Erro", "Erro ao solicitar permissão.");
        setShowImportarModal(false);
        return;
      }
    }
    try {
      const { Directory, File, StorageAccessFramework } = FileSystem;

      // Solicita permissão para o usuário escolher a pasta
      const perm =
        await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert("Permissão negada", "Não foi possível acessar a pasta.");
        setShowImportarModal(false);
        return;
      }

      // Lista arquivos na pasta escolhida
      const files = await StorageAccessFramework.readDirectoryAsync(
        perm.directoryUri
      );
      console.log("[importarColecaoTemas] Arquivos encontrados:", files);

      let importados = 0;
      for (const fileUri of files) {
        if (fileUri.endsWith(".json")) {
          try {
            const content = await FileSystem.readAsStringAsync(fileUri);
            console.log(
              `[importarColecaoTemas] Conteúdo lido de ${fileUri}:`,
              content
            );
            let data;
            try {
              data = JSON.parse(content);
              console.log(
                `[importarColecaoTemas] JSON.parse bem-sucedido para ${fileUri}:`,
                data
              );
            } catch (err) {
              console.log(
                `[importarColecaoTemas] Erro ao fazer JSON.parse do arquivo ${fileUri}:`,
                err,
                content
              );
              continue;
            }
            const resultTema = await importarTemaObjeto(data);
            console.log(
              `[importarColecaoTemas] Resultado da importação do tema ${data.nome}:`,
              resultTema
            );
            if (resultTema) importados++;
          } catch (err) {
            console.log(
              `[importarColecaoTemas] Erro ao ler arquivo ${fileUri}:`,
              err
            );
          }
        }
      }
      const lista = await listarTemas(db);
      setTemas(lista || []);
      Alert.alert(
        "Importação concluída",
        `Foram importados ${importados} tema(s) da coleção.`
      );
    } catch (e) {
      console.log("[importarColecaoTemas] Erro geral:", e);
      Alert.alert("Erro", "Falha ao importar coleção de temas.");
    }
    setShowImportarModal(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, padding: 16 }}>
      <TouchableOpacity onPress={goBack}>
        <Text style={{ color: "#9ca3af" }}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Temas</Text>

      <View style={{ flexDirection: "row", marginBottom: 10 }}>
        <TouchableOpacity
          style={[styles.button, { flex: 1, marginRight: 8 }]}
          onPress={() => {
            setTemaEditando(null);
            setShowTemaModal(true);
          }}
        >
          <Text style={styles.btText}>Adicionar novo tema</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, { flex: 1, backgroundColor: "#1e40af" }]}
          onPress={() => setShowImportarModal(true)}
        >
          <Text style={styles.btText}>Importar tema</Text>
        </TouchableOpacity>
      </View>

      <Text style={{ color: "#fff", marginTop: 12 }}>Temas cadastrados:</Text>

      {temas === null ? (
        <Text style={{ color: "#fff", marginTop: 8 }}>Carregando...</Text>
      ) : temas.length === 0 ? (
        <Text style={{ color: "#fff", marginTop: 8 }}>
          Nenhum tema cadastrado
        </Text>
      ) : (
        <FlatList
          data={temas}
          keyExtractor={(i) => i.id?.toString() || Math.random().toString()}
          renderItem={({ item }) =>
            item ? (
              <View style={styles.item}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: "#fff", flex: 1 }}>{item.nome}</Text>
                  <Text
                    style={{ color: "#9ca3af", fontSize: 14, marginLeft: 8 }}
                  >
                    Qtd. Perguntas: {item.quantidade ?? 0}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", marginTop: 8 }}>
                  <TouchableOpacity
                    style={[styles.actionBt, { backgroundColor: "#1e40af" }]}
                    onPress={() => {
                      setTemaEditando(item);
                      setShowTemaModal(true);
                    }}
                  >
                    <Text style={{ color: "#fff" }}>Editar Tema</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBt, { backgroundColor: "#166534" }]}
                    onPress={() => setTemaPerguntas(item)}
                  >
                    <Text style={{ color: "#fff" }}>Alterar Perguntas</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBt, { backgroundColor: "#b91c1c" }]}
                    onPress={() =>
                      Alert.alert(
                        "Apagar tema",
                        "Tem certeza que deseja apagar este tema e todas as perguntas dele?",
                        [
                          { text: "Cancelar", style: "cancel" },
                          {
                            text: "Apagar",
                            style: "destructive",
                            onPress: () => apagarTema(item.id),
                          },
                        ]
                      )
                    }
                  >
                    <Text style={{ color: "#fff" }}>Apagar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {temaPerguntas && (
        <PerguntasDoTemaScreen
          db={db}
          tema={temaPerguntas}
          onClose={() => setTemaPerguntas(null)}
        />
      )}

      <TemaModal
        visible={showTemaModal}
        onSalvar={salvarTema}
        onClose={() => {
          setShowTemaModal(false);
          setTemaEditando(null);
        }}
        tema={temaEditando}
      />

      <ImportarTemaModal
        visible={showImportarModal}
        onImportarArquivo={importarTemaArquivo}
        onImportarColecao={importarColecaoTemas}
        onClose={() => setShowImportarModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 54,
    fontFamily: "BebasNeue_400Regular",
    color: "#fff",
    marginTop: 8,
    marginBottom: 12,
  },
  input: {
    backgroundColor: CORES.inputBg,
    color: CORES.inputText,
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  button: {
    backgroundColor: CORES.button,
    padding: 14,
    borderRadius: 8,
    marginBottom: 12,
  },
  btText: {
    color: CORES.buttonText,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 16,
  },
  item: {
    padding: 10,
    marginTop: 8,
    backgroundColor: CORES.itemBg,
    borderRadius: 6,
  },
  actionBt: {
    padding: 8,
    borderRadius: 6,
    marginRight: 8,
  },
});
