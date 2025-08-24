import { MongoClient, ServerApiVersion } from 'mongodb';

const uri = "mongodb+srv://dbuser:admin@cluster0.whqvfjl.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";




export const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

export async function connectToDatabase() {
  try {
    await client.connect();
    await client.db("product").command({ ping: 1 });
    console.log("Successfully connected to MongoDB Atlas!");
    return client;
  } catch (error) {
    console.error("Connection failed:", error);
    process.exit(1);
  }
}





