require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/product");
const userRoutes = require("./routes/user");
const roleRoutes = require("./routes/role");
const dashboardRoutes = require("./routes/dashboard");
const tiendasRoutes = require("./routes/tiendas");
const categoriasRoutes = require("./routes/categorias");

const app = express();

app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());

app.use("/api/auth", authRoutes);

app.use("/api/products", productRoutes);

app.use("/api/users", userRoutes);

app.use("/api/roles", roleRoutes);

app.use("/api/dashboard", dashboardRoutes);

app.use("/api/tiendas", tiendasRoutes);

app.use("/api/categorias", categoriasRoutes);

app.get("/", (req, res) => {
  res.send("API funcionando TechStore");
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Servidor TechStore puerto ${PORT}`);
});

server.on('error', (e) => {
  console.error('SERVER ERROR:', e);
});
