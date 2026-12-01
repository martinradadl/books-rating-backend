import { initMongo } from "../mongo-setup";
import { addBookLists } from "./seed-db";

(async () => {
  try {
    console.info("Initializing connection with Mongo");
    await initMongo();
    addBookLists().then(() => {
      process.exit(0);
    });
  } catch {
    process.exit(1);
  }
})();
