require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const { getApiUrl } = require("@repo/config");
const { app } = require("./app");

const port = Number(process.env.PORT || 3001);
const server = app.listen(port, () => {
  console.log(`API listening on ${getApiUrl()} (port ${port})`);
});

module.exports = { app, server };
