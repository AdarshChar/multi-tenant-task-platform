const { redis } = require("../redis");

async function main() {
  await redis.set("smoke:test", "hello-redis", "EX", 30);
  console.log("GET:", await redis.get("smoke:test"));
  console.log("TTL:", await redis.ttl("smoke:test"));
  redis.disconnect();
}

main();