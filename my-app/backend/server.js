// backend/server.js
const app = require("./app");
const { initDb } = require("./db");

const PORT = process.env.PORT || 3001;

async function start() {
  try {
    await initDb();
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Backend server running on http://0.0.0.0:${PORT}`);
});

  } catch (err) {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  }
}

start();

