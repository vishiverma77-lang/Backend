import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dns from 'dns';

// Fix for Windows Node.js querySrv ECONNREFUSED with MongoDB Atlas
dns.setServers(['8.8.8.8', '1.1.1.1']);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error("❌ Error: MONGO_URI is missing in .env file!");
  process.exit(1);
}

const backupDir = path.join(__dirname, '..', 'mongodb_backup');

async function runRestore() {
  if (!fs.existsSync(backupDir)) {
    console.error(`❌ Backup directory does not exist: ${backupDir}`);
    process.exit(1);
  }

  console.log("🚀 Connecting to Target MongoDB...");
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected successfully to Target MongoDB!");

    const db = mongoose.connection.db;
    const files = fs.readdirSync(backupDir).filter(f => f.endsWith('.json') && f !== 'backup_summary.json');

    console.log(`📦 Found ${files.length} collection backup file(s) to restore.`);

    for (const file of files) {
      const colName = file.replace('.json', '');
      const filePath = path.join(backupDir, file);
      const rawData = fs.readFileSync(filePath, 'utf-8');
      const docs = JSON.parse(rawData);

      console.log(`⏳ Restoring collection: ${colName} (${docs.length} documents)...`);

      if (docs.length > 0) {
        // Transform MongoDB ObjectId if needed, or insert directly
        const collection = db.collection(colName);
        
        // Option: clear existing documents before restore to avoid duplicate key errors
        await collection.deleteMany({});
        
        const convertedDocs = docs.map(doc => {
          if (doc._id && typeof doc._id === 'string' && doc._id.length === 24) {
            try {
              return { ...doc, _id: new mongoose.Types.ObjectId(doc._id) };
            } catch {
              return doc;
            }
          }
          return doc;
        });

        await collection.insertMany(convertedDocs);
        console.log(`   ✔️ Restored ${docs.length} document(s) into '${colName}'`);
      } else {
        console.log(`   ℹ️ Collection '${colName}' was empty, skipped insertion.`);
      }
    }

    console.log("\n🎉 ==================================================");
    console.log(`✅ MongoDB Restore Completed Successfully!`);
    console.log("====================================================\n");

  } catch (error) {
    console.error("❌ Restore failed with error:", error);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB.");
    process.exit(0);
  }
}

runRestore();
