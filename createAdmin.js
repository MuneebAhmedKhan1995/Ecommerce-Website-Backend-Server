import { client } from "./dbConfig.js";
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

async function createAdmin() {
    try {
        await client.connect();
        const myDB = client.db("Ecommerce");
        const Rejister = myDB.collection("Rejistaration");
        
        const adminUser = await Rejister.findOne({ email: "admin2025@gmail.com" });
        
        if (!adminUser) {
            const hashedpassword = await bcrypt.hashSync("admin123");
            console.log("Hashed password:", hashedpassword);
            
            await Rejister.insertOne({
                firstName: "Admin",
                lastName: "User",
                email: "admin2025@gmail.com",
                password: hashedpassword,
                phone: "03001234567",
                isVerified: true,
                isAdmin: true,
                otp: null,
                otpExpires: null
            });
            
            console.log('✅ Admin user created successfully!');
            console.log('📧 Email: admin2025@gmail.com');
            console.log('🔑 Password: admin123');
        } else {
            console.log('ℹ️ Admin user already exists');
        }
        
        await client.close();
    } catch (error) {
        console.error('❌ Error creating admin:', error.message);
    }
}

// Run the function
createAdmin();