import { initMongo } from "../mongo-setup";
import { addUsers } from "./seed-db";

(async () => {
  try {
    console.info("Initializing connection with Mongo");
    await initMongo();
    addUsers().then(() => {
      process.exit(0);
    });
  } catch {
    process.exit(1);
  }
})();
