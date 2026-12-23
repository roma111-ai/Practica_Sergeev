const express = require("express"),
  session = require("express-session"),
  bcrypt = require("bcryptjs");
const { Pool } = require("pg"),
  { calcPrice } = require("./price");
const db = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgres://postgres:postgres@localhost:5432/service",
});
const app = express();
app.use(express.json(), express.static("public"));
app.use(
  session({
    secret: process.env.SECRET || "practice",
    resave: false,
    saveUninitialized: false,
    cookie: { sameSite: "strict" },
  }),
);
const h = (fn) => (req, res) =>
  fn(req, res).catch((e) => {
    console.error(e);
    res.status(400).json({ error: "Проверьте введённые данные" });
  });
const q = async (sql, p) => (await db.query(sql, p)).rows;
const auth =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.session.user?.role)
      ? next()
      : res.status(403).json({ error: "Нет доступа" });
const staff = auth("admin", "manager"),
  admin = auth("admin");

app.post(
  "/api/login",
  h(async (req, res) => {
    const [u] = await q(
      "SELECT u.*, r.name role FROM users u JOIN roles r ON r.id=u.role_id WHERE login=$1",
      [req.body.login],
    );
    if (
      !u ||
      !(await bcrypt.compare(String(req.body.password), u.password_hash))
    )
      return res.status(401).json({ error: "Неверный логин или пароль" });
    req.session.user = { id: u.id, role: u.role };
    res.json(req.session.user);
  }),
);
app.post("/api/logout", (req, res) => req.session.destroy(() => res.json({})));
app.get(
  "/api/data",
  staff,
  h(async (req, res) =>
    res.json({
      role: req.session.user.role,
      types: await q("SELECT * FROM device_types ORDER BY id"),
      statuses: await q("SELECT * FROM statuses ORDER BY id"),
      orders:
        await q(`SELECT o.id, c.full_name, c.phone, d.name device, o.problem, o.price, o.status_id FROM orders o
    JOIN clients c ON c.id=o.client_id JOIN device_types d ON d.id=o.device_type_id ORDER BY o.id DESC`),
      users:
        req.session.user.role === "admin"
          ? await q(
              "SELECT u.id, u.login, r.name role FROM users u JOIN roles r ON r.id=u.role_id ORDER BY u.id",
            )
          : [],
    }),
  ),
);
app.post(
  "/api/orders",
  staff,
  h(async (req, res) => {
    const b = req.body;
    if (![b.name, b.phone, b.problem].every((s) => s?.trim()))
      throw new Error("empty");
    const price = calcPrice(Number(b.hours), Number(b.parts), b.urgent);
    await q(
      `WITH c AS (INSERT INTO clients(full_name,phone) VALUES($1,$2) RETURNING id),
    o AS (INSERT INTO orders(client_id,device_type_id,problem,price) SELECT id,$3,$4,$5 FROM c RETURNING id,status_id)
    INSERT INTO order_history(order_id,status_id,user_id) SELECT id,status_id,$6 FROM o`,
      [b.name, b.phone, b.type, b.problem, price, req.session.user.id],
    );
    res.json({});
  }),
);
app.put(
  "/api/orders/:id",
  staff,
  h(async (req, res) => {
    await q(
      `WITH o AS (UPDATE orders SET status_id=$1 WHERE id=$2 RETURNING id,status_id)
    INSERT INTO order_history(order_id,status_id,user_id) SELECT id,status_id,$3 FROM o`,
      [req.body.status, req.params.id, req.session.user.id],
    );
    res.json({});
  }),
);
app.delete(
  "/api/orders/:id",
  admin,
  h(async (req, res) => {
    await q("DELETE FROM orders WHERE id=$1", [req.params.id]);
    res.json({});
  }),
);

app.put(
  "/api/orders/:id/edit",
  staff,
  h(async (req, res) => {
    const b = req.body;
    if (![b.name, b.phone, b.problem].every((s) => s?.trim()) || !b.price)
      throw new Error("empty");
    await q(
      `WITH o AS (
         UPDATE orders
         SET device_type_id=$1, problem=$2, price=$3
         WHERE id=$4
         RETURNING client_id
       )
       UPDATE clients
       SET full_name=$5, phone=$6
       WHERE id IN (SELECT client_id FROM o)`,
      [b.type, b.problem, b.price, req.params.id, b.name, b.phone],
    );
    res.json({});
  }),
);


const addUser = async (login, password, role) =>
  q(
    "INSERT INTO users(login,password_hash,role_id) SELECT $1,$2,id FROM roles WHERE name=$3 ON CONFLICT(login) DO NOTHING",
    [login, await bcrypt.hash(password, 10), role],
  );
app.post(
  "/api/users",
  admin,
  h(async (req, res) => {
    const { login, password, role } = req.body;
    if (!login?.trim() || !password) throw new Error("empty");
    await addUser(login, password, role);
    res.json({});
  }),
);
(async () => {
  await addUser("admin", "admin123", "admin");
  await addUser("manager", "manager123", "manager");
  app.listen(3000, "0.0.0.0", () => console.log("http://localhost:3000"));
})().catch((e) => {
  console.error("Ошибка подключения к базе:", e.message);
  process.exit(1);
});
