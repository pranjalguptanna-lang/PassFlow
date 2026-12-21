import dotenv from "dotenv";
import mongoose from "mongoose";
import { User } from "../models/User.js";

dotenv.config();

const email = process.argv[2]?.trim().toLowerCase();

if (!email) {
  console.error("Usage: node src/scripts/makeAdmin.js <user-email>");
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is missing in server/.env");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI);
  const user = await User.findOneAndUpdate(
    { email },
    { $set: { role: "ADMIN", isVerified: true } },
    { new: true }
  );

  if (!user) {
    console.error(`No user found with email: ${email}`);
    console.error("Register that account in PassFlow first, then re-run this command.");
    process.exit(1);
  }

  console.log(`Success! ${user.name} (${user.email}) is now an ADMIN.`);
} catch (err) {
  console.error("Error promoting user:", err.message);
  process.exit(1);
} finally {
  await mongoose.disconnect();
}
