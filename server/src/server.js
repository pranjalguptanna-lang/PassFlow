import "dotenv/config";
import app from "./app.js";
import { connectDB } from "./config/db.js";
import { startHoldExpirySweeper } from "./services/holdExpiryService.js";

const PORT = process.env.PORT || 5001;

const startServer = async () => {
  await connectDB();
  startHoldExpirySweeper();

  app.listen(PORT, () => {
    console.log(`PassFlow Server running on http://localhost:${PORT}`);
  });
};

startServer();