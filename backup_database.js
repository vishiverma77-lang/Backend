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

async function runBackup() {
  console.log("🚀 Connecting to MongoDB...");
  try {
    await mongoose.connect(MONGO_URI);
    console.log("✅ Connected successfully to MongoDB!");

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    console.log(`📦 Found ${collections.length} collection(s) to backup.`);

    const summary = {
      timestamp: new Date().toISOString(),
      database: db.databaseName,
      totalCollections: collections.length,
      collections: {}
    };

    for (const col of collections) {
      const colName = col.name;
      console.log(`⏳ Backing up collection: ${colName}...`);
      
      const documents = await db.collection(colName).find({}).toArray();
      const filePath = path.join(backupDir, `${colName}.json`);

      fs.writeFileSync(filePath, JSON.stringify(documents, null, 2), 'utf-8');
      
      summary.collections[colName] = documents.length;
      console.log(`   ✔️ Saved ${documents.length} document(s) -> ${colName}.json`);
    }

    fs.writeFileSync(
      path.join(backupDir, 'backup_summary.json'),
      JSON.stringify(summary, null, 2),
      'utf-8'
    );

    console.log("\n🎉 ==================================================");
    console.log(`✅ MongoDB Backup Completed Successfully!`);
    console.log(`📁 Backup Folder: ${backupDir}`);
    console.log(`📊 Summary:`, JSON.stringify(summary.collections, null, 2));
    console.log("====================================================\n");

  } catch (error) {
    console.error("❌ Backup failed with error:", error);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB.");
    process.exit(0);
  }
}

runBackup();
