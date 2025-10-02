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
import Icon from "react-native-vector-icons/MaterialIcons";
import { listarTemas, inserirTema } from "../database";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { COLORS } from "../theme";

function TemaModal({ visible, onSalvar, onClose, tema }) {
  const [nome, setNome] = useState(tema?.nome || "");
  useEffect(() => {
    setNome(tema?.nome || "");
  }, [tema, visible]);
  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>
            {tema ? "Editar Tema" : "Adicionar novo tema"}
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Nome do tema"
            value={nome}
            onChangeText={setNome}
            placeholderTextColor={COLORS.itemSubText}
          />
          <View style={styles.modalActions}>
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
              <Icon name="check" size={20} color={COLORS.buttonText} />
              <Text style={styles.btText}>Salvar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.buttonDanger, { flex: 1 }]}
              onPress={onClose}
            >
              <Icon name="close" size={20} color={COLORS.buttonText} />
              <Text style={styles.btText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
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
    <SafeAreaView style={styles.container}>
      <TouchableOpacity onPress={goBack} style={styles.backBt}>
        <Icon name="arrow-back" size={24} color={COLORS.buttonText} />
        <Text style={styles.btText}>Voltar</Text>
      </TouchableOpacity>

      <Text style={styles.title}>Temas</Text>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={[
            styles.button,
            styles.buttonPrimary,
            { flex: 1, marginRight: 8 },
          ]}
          onPress={() => {
            setTemaEditando(null);
            setShowTemaModal(true);
          }}
        >
          <Icon name="add" size={22} color={COLORS.buttonText} />
          <Text style={styles.btText}>Adicionar novo tema</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.button, styles.buttonPrimary, { flex: 1 }]}
          onPress={() => setShowImportarModal(true)}
        >
          <Icon name="file-upload" size={22} color={COLORS.buttonText} />
          <Text style={styles.btText}>Importar tema</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Temas cadastrados:</Text>

      {temas === null ? (
        <Text style={styles.loadingText}>Carregando...</Text>
      ) : temas.length === 0 ? (
        <Text style={styles.loadingText}>Nenhum tema cadastrado</Text>
      ) : (
        <FlatList
          data={temas}
          keyExtractor={(i) => i.id?.toString() || Math.random().toString()}
          renderItem={({ item }) =>
            item ? (
              <View style={styles.item}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemTitle}>{item.nome}</Text>
                  <Text style={styles.itemQtd}>
                    Qtd. Perguntas: {item.quantidade ?? 0}
                  </Text>
                </View>
                <View style={styles.itemActions}>
                  <TouchableOpacity
                    style={[styles.actionBt, styles.buttonPrimary]}
                    onPress={() => {
                      setTemaEditando(item);
                      setShowTemaModal(true);
                    }}
                  >
                    <Icon name="edit" size={18} color={COLORS.buttonText} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBt, styles.buttonSuccess]}
                    onPress={() => setTemaPerguntas(item)}
                  >
                    <Icon name="quiz" size={18} color={COLORS.buttonText} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBt, styles.buttonDanger]}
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
                    <Icon name="delete" size={18} color={COLORS.buttonText} />
                  </TouchableOpacity>
                </View>
              </View>
            ) : null
          }
        />
      )}

      {/* ...modais... */}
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
    fontSize: 48,
    fontFamily: "BebasNeue_400Regular",
    color: COLORS.buttonText,
    textAlign: "center",
    marginBottom: 32,
    marginTop: 16,
    lineHeight: 52,
  },
  actionsRow: {
    flexDirection: "row",
    marginBottom: 18,
    gap: 8,
  },
  sectionTitle: {
    color: COLORS.itemText,
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 8,
    marginTop: 8,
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
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  itemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  itemTitle: {
    color: COLORS.itemText,
    fontSize: 20,
    fontWeight: "bold",
    flex: 1,
  },
  itemQtd: {
    color: COLORS.itemSubText,
    fontSize: 14,
    marginLeft: 8,
  },
  itemActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBt: {
    padding: 8,
    borderRadius: 6,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    backgroundColor: COLORS.button,
    padding: 14,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
  },
  buttonPrimary: { backgroundColor: COLORS.buttonPrimary },
  buttonDanger: { backgroundColor: COLORS.buttonDanger },
  buttonSuccess: { backgroundColor: COLORS.buttonSuccess },
  btText: {
    color: COLORS.buttonText,
    textAlign: "center",
    fontWeight: "700",
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.modalOverlay,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    backgroundColor: COLORS.card,
    padding: 24,
    borderRadius: 12,
    width: "90%",
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.button,
    marginBottom: 16,
    textAlign: "center",
  },
  input: {
    backgroundColor: COLORS.inputBg,
    color: COLORS.inputText,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    fontSize: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  modalActions: {
    flexDirection: "row",
    marginTop: 18,
    gap: 8,
  },
});
