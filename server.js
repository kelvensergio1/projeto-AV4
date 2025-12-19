// Servidor principal 

const express = require("express");
const exphbs = require("express-handlebars");
const initDb = require("./db");

const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

const handlebars = exphbs.create({
  helpers: {
    ifEquals(a, b, options) {
      return a == b ? options.fn(this) : options.inverse(this);
    }
  }
});

app.engine("handlebars", handlebars.engine);
app.set("view engine", "handlebars");
app.set("views", __dirname + "/views");

initDb().then(db => {

  app.get("/", (req, res) => res.render("home"));

 
  // Crud Usuários
  
  app.get("/usuarios", (req, res) => {
    const usuarios = db.prepare("SELECT * FROM usuarios ORDER BY nome").all();
    res.render("usuarios/list", { usuarios });
  });

  app.post("/usuarios", (req, res) => {
    db.prepare("INSERT INTO usuarios (nome) VALUES (?)")
      .run([req.body.nome]);
    res.redirect("/usuarios");
  });

  app.get("/usuarios/editar/:id", (req, res) => {
    const usuario = db.prepare("SELECT * FROM usuarios WHERE id=?")
      .get([req.params.id]);
    res.render("usuarios/edit", { usuario });
  });

  app.post("/usuarios/editar/:id", (req, res) => {
    db.prepare("UPDATE usuarios SET nome=? WHERE id=?")
      .run([req.body.nome, req.params.id]);
    res.redirect("/usuarios");
  });

  app.post("/usuarios/delete/:id", (req, res) => {
    db.prepare("DELETE FROM usuarios WHERE id=?").run([req.params.id]);
    res.redirect("/usuarios");
  });

  
  // CRUD CARTÕES
 
  app.get("/cartoes", (req, res) => {
    const usuarios = db.prepare("SELECT * FROM usuarios").all();
    const cartoes = db.prepare(`
      SELECT c.*, u.nome AS usuarioNome
      FROM cartoes c
      JOIN usuarios u ON u.id = c.usuario_id
    `).all();
    res.render("cartoes/list", { cartoes, usuarios });
  });

  app.post("/cartoes", (req, res) => {
    db.prepare("INSERT INTO cartoes (nome, usuario_id) VALUES (?,?)")
      .run([req.body.nome, req.body.usuarioId]);
    res.redirect("/cartoes");
  });

  app.get("/cartoes/editar/:id", (req, res) => {
    const cartao = db.prepare("SELECT * FROM cartoes WHERE id=?")
      .get([req.params.id]);
    const usuarios = db.prepare("SELECT * FROM usuarios").all();
    res.render("cartoes/edit", { cartao, usuarios });
  });

  app.post("/cartoes/editar/:id", (req, res) => {
    db.prepare("UPDATE cartoes SET nome=?, usuario_id=? WHERE id=?")
      .run([req.body.nome, req.body.usuarioId, req.params.id]);
    res.redirect("/cartoes");
  });

  app.post("/cartoes/delete/:id", (req, res) => {
    db.prepare("DELETE FROM cartoes WHERE id=?").run([req.params.id]);
    res.redirect("/cartoes");
  });

  
  // Crud Categorias
  
  app.get("/categorias", (req, res) => {
    const categorias = db.prepare("SELECT * FROM categorias").all();
    res.render("categorias/list", { categorias });
  });

  app.post("/categorias", (req, res) => {
    const { nome, descricao, cor } = req.body;
    db.prepare("INSERT INTO categorias (nome,descricao,cor) VALUES (?,?,?)")
      .run([nome, descricao, cor]);
    res.redirect("/categorias");
  });

  app.get("/categorias/editar/:id", (req, res) => {
    const categoria = db.prepare("SELECT * FROM categorias WHERE id=?")
      .get([req.params.id]);
    res.render("categorias/edit", { categoria });
  });

  app.post("/categorias/editar/:id", (req, res) => {
    const { nome, descricao, cor } = req.body;
    db.prepare("UPDATE categorias SET nome=?,descricao=?,cor=? WHERE id=?")
      .run([nome, descricao, cor, req.params.id]);
    res.redirect("/categorias");
  });

  app.post("/categorias/delete/:id", (req, res) => {
    db.prepare("DELETE FROM categorias WHERE id=?").run([req.params.id]);
    res.redirect("/categorias");
  });

  
  // Crud Gastos
 
  app.get("/gastos", (req, res) => {
    const cartoes = db.prepare("SELECT * FROM cartoes").all();
    const gastos = db.prepare(`
      SELECT g.*, c.nome AS cartaoNome
      FROM gastos g
      JOIN cartoes c ON c.id = g.cartao_id
    `).all();
    res.render("gastos/list", { gastos, cartoes });
  });

  app.post("/gastos", (req, res) => {
    const usuarioId = db.prepare(
      "SELECT usuario_id FROM cartoes WHERE id=?"
    ).get([req.body.cartaoId]).usuario_id;

    db.prepare(`
      INSERT INTO gastos (descricao, valor, cartao_id, usuario_id, data_gasto)
    VALUES (?, ?, ?, ?, DATE('now'))
    `).run([
      req.body.descricao,
      req.body.valor,
      req.body.cartaoId,
      usuarioId
    ]);

    res.redirect("/gastos");
  });

  app.get("/gastos/editar/:id", (req, res) => {
    const gasto = db.prepare("SELECT * FROM gastos WHERE id=?")
      .get([req.params.id]);
    const cartoes = db.prepare("SELECT * FROM cartoes").all();
    res.render("gastos/edit", { gasto, cartoes });
  });

  app.post("/gastos/editar/:id", (req, res) => {
    db.prepare(`
      UPDATE gastos SET descricao=?, valor=?, cartao_id=?
      WHERE id=?
    `).run([
      req.body.descricao,
      req.body.valor,
      req.body.cartaoId,
      req.params.id
    ]);
    res.redirect("/gastos");
  });

  app.post("/gastos/delete/:id", (req, res) => {
    db.prepare("DELETE FROM gastos WHERE id=?").run([req.params.id]);
    res.redirect("/gastos");
  });

  
  // Crud faturas

  app.get("/faturas", (req, res) => {
    const faturas = db.prepare(`
      SELECT f.*, c.nome AS cartao_nome
      FROM faturas f
      JOIN cartoes c ON c.id = f.cartao_id
    `).all();
    const cartoes = db.prepare("SELECT * FROM cartoes").all();
    res.render("faturas/list", { faturas, cartoes });
  });

  app.post("/faturas", (req, res) => {
    const { cartaoId, mes, ano, data_vencimento } = req.body;
    db.prepare(`
      INSERT INTO faturas (cartao_id,mes,ano,data_vencimento)
      VALUES (?,?,?,?)
    `).run([cartaoId, mes, ano, data_vencimento]);
    res.redirect("/faturas");
  });

  // Editar fatura - Tela
app.get("/faturas/editar/:id", (req, res) => {
  const fatura = db.prepare(`
    SELECT * FROM faturas WHERE id=?
  `).get([req.params.id]);

  const cartoes = db.prepare("SELECT * FROM cartoes").all();

  res.render("faturas/edit", { fatura, cartoes });
});

// Editar fatura
app.post("/faturas/editar/:id", (req, res) => {
  const { cartaoId, mes, ano, data_vencimento } = req.body;

  db.prepare(`
    UPDATE faturas
    SET cartao_id=?, mes=?, ano=?, data_vencimento=?
    WHERE id=?
  `).run([cartaoId, mes, ano, data_vencimento, req.params.id]);

  res.redirect("/faturas");
});

// Excluir fatura
app.post("/faturas/delete/:id", (req, res) => {
  db.prepare("DELETE FROM faturas WHERE id=?")
    .run([req.params.id]);

  res.redirect("/faturas");
});


  
  // Crud Orçamentos

  app.get("/orcamentos", (req, res) => {
    const orcamentos = db.prepare(`
      SELECT o.*, u.nome AS usuario_nome, c.nome AS categoria_nome
      FROM orcamentos o
      JOIN usuarios u ON u.id = o.usuario_id
      JOIN categorias c ON c.id = o.categoria_id
    `).all();

    const usuarios = db.prepare("SELECT * FROM usuarios").all();
    const categorias = db.prepare("SELECT * FROM categorias").all();

    res.render("orcamentos/list", { orcamentos, usuarios, categorias });
  });

  app.post("/orcamentos", (req, res) => {
    const { usuarioId, categoriaId, mes, ano, limite_gasto } = req.body;
    db.prepare(`
      INSERT INTO orcamentos (usuario_id,categoria_id,mes,ano,limite_gasto)
      VALUES (?,?,?,?,?)
    `).run([usuarioId, categoriaId, mes, ano, limite_gasto]);
    res.redirect("/orcamentos");
  });

  app.get("/orcamentos/editar/:id", (req, res) => {
    const orcamento = db.prepare("SELECT * FROM orcamentos WHERE id=?")
      .get([req.params.id]);
    const usuarios = db.prepare("SELECT * FROM usuarios").all();
    const categorias = db.prepare("SELECT * FROM categorias").all();
    res.render("orcamentos/edit", { orcamento, usuarios, categorias });
  });

  app.post("/orcamentos/editar/:id", (req, res) => {
    const { usuarioId, categoriaId, mes, ano, limite_gasto } = req.body;
    db.prepare(`
      UPDATE orcamentos SET usuario_id=?, categoria_id=?, mes=?, ano=?, limite_gasto=?
      WHERE id=?
    `).run([usuarioId, categoriaId, mes, ano, limite_gasto, req.params.id]);
    res.redirect("/orcamentos");
  });

  app.post("/orcamentos/delete/:id", (req, res) => {
    db.prepare("DELETE FROM orcamentos WHERE id=?").run([req.params.id]);
    res.redirect("/orcamentos");
  });

  
  // Resumos
  
  app.get("/resumos", (req, res) => {
    const usuarios = db.prepare("SELECT * FROM usuarios").all();
    const resumos = db.prepare(`
      SELECT r.*, u.nome AS usuario_nome
      FROM resumos r
      JOIN usuarios u ON u.id = r.usuario_id
    `).all();
    res.render("resumos/list", { usuarios, resumos });
  });
  
  app.post("/resumos", (req, res) => {
  const { usuarioId, mes, ano } = req.body;

  const mesFormatado = String(mes).padStart(2, "0");
  const filtroData = `${ano}-${mesFormatado}%`;

  // Soma dos gastos
  const total = db.prepare(`
    SELECT 
      COALESCE(SUM(valor), 0) AS total,
      COUNT(*) AS transacoes
    FROM gastos
    WHERE usuario_id = ?
    AND data_gasto LIKE ?
  `).get([usuarioId, filtroData]);

  // Verifica se o resumo já existe
  const resumoExistente = db.prepare(`
    SELECT id FROM resumos
    WHERE usuario_id = ? AND mes = ? AND ano = ?
  `).get([usuarioId, mes, ano]);

  if (resumoExistente) {

    // atualiza
    db.prepare(`
      UPDATE resumos
      SET total_gasto = ?, numero_transacoes = ?
      WHERE id = ?
    `).run([
      total.total,
      total.transacoes,
      resumoExistente.id
    ]);
  } else {

    // insere
    db.prepare(`
      INSERT INTO resumos (usuario_id, mes, ano, total_gasto, numero_transacoes)
      VALUES (?, ?, ?, ?, ?)
    `).run([
      usuarioId,
      mes,
      ano,
      total.total,
      total.transacoes
    ]);
  }

  res.redirect("/resumos");
});

  // DASHBOARD
  
  app.get("/dashboard", (req, res) => {
    const totalUsuarios = db.prepare("SELECT COUNT(*) AS t FROM usuarios").get().t;
    const totalGastos = db.prepare("SELECT COUNT(*) AS t FROM gastos").get().t;
    const totalCartoes = db.prepare("SELECT COUNT(*) AS t FROM cartoes").get().t;

    res.render("dashboard", {
      totalUsuarios,
      totalGastos,
      totalCartoes
    });
  });

  app.listen(3000, () =>
    console.log("Rodando em http://localhost:3000")
  );

});