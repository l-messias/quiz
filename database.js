import * as SQLite from "expo-sqlite";

export const openDatabase = async () => {
  const db = await SQLite.openDatabaseAsync("n2quiz.db");
  await db.execAsync(`PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS temas (
id INTEGER PRIMARY KEY AUTOINCREMENT,
nome TEXT UNIQUE
);
CREATE TABLE IF NOT EXISTS perguntas (
id INTEGER PRIMARY KEY AUTOINCREMENT,
enunciado TEXT,
temaId INTEGER,
alternativa0 TEXT,
alternativa1 TEXT,
alternativa2 TEXT,
alternativa3 TEXT,
correta INTEGER,
FOREIGN KEY(temaId) REFERENCES temas(id)
);
`);
  return db;
};

export const inserirTema = async (db, nome) => {
  await db.runAsync("INSERT INTO temas (nome) VALUES (?)", [nome]);
};
export const listarTemas = async (db) => {
  return await db.getAllAsync(
    "SELECT t.*, (SELECT COUNT(*) FROM perguntas p WHERE p.temaId = t.id) as quantidade FROM temas t ORDER BY t.nome ASC"
  );
};
export const inserirPergunta = async (db, pergunta) => {
  const { enunciado, temaId, alternativas, correta } = pergunta;
  await db.runAsync(
    `INSERT INTO perguntas (enunciado, temaId, alternativa0, alternativa1, alternativa2, alternativa3, correta) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      enunciado,
      temaId,
      alternativas[0],
      alternativas[1],
      alternativas[2],
      alternativas[3],
      correta,
    ]
  );
};
export const listarPerguntas = async (db) => {
  return await db.getAllAsync(
    "SELECT p.*, t.nome as tema FROM perguntas p LEFT JOIN temas t ON t.id = p.temaId ORDER BY p.id ASC"
  );
};
export const buscarPerguntasPorTema = async (db, temaId) => {
  return await db.getAllAsync(
    "SELECT * FROM perguntas WHERE temaId = ? ORDER BY id ASC",
    [temaId]
  );
};
export const buscarTemaPorId = async (db, id) => {
  const rows = await db.getAllAsync("SELECT * FROM temas WHERE id = ?", [id]);
  return rows[0] || null;
};
export const limparTudo = async (db) => {
  await db.runAsync("DELETE FROM perguntas");
  await db.runAsync("DELETE FROM temas");
};
