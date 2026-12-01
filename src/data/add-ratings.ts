import { initMongo } from "../mongo-setup";
import { addRatings } from "./seed-db";

(async () => {
  try {
    console.info("Initializing connection with Mongo");
    await initMongo();
    addRatings().then(() => {
      process.exit(0);
    });
  } catch {
    process.exit(1);
  }
})();
