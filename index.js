import express from "express";
import productRoutes from "./Routes/productRoutes.js"
import authRoutes from "./Routes/authRoutes.js"
import categoriesRoutes from "./Routes/CatagoriesRoutes.js" 
import { connectToDatabase } from "./dbConfig.js";
import dotenv from 'dotenv';
import cookieParser from "cookie-parser";
import jwt from 'jsonwebtoken'

const app = express();
const port = process.env.PORT || 3001;

app.use(express.json());
dotenv.config()
app.use(cookieParser());

app.use(authRoutes)

const authenticateAdmin = (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } 
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    
    if (!token) {
      return res.send({
        status: 0,
        message: "Token not found. Please provide token in Authorization header or cookies."
      });
    }
    
    let decoded = jwt.verify(token, process.env.SECRET_KEY);
    
    if (!decoded.isAdmin) {
      return res.send({
        status: 0,
        message: "Access denied. Admin privileges required"
      });
    }
    
    req.user = decoded;
    next();
  } catch (error) {
    return res.send({
      status: 0,
      error: error.message,
      message: "Invalid Token"
    });
  }
};

app.use('/products', authenticateAdmin, productRoutes);
app.use('/categories', authenticateAdmin, categoriesRoutes);

const authenticateUser = (req, res, next) => {
  try {
    if (!req.cookies.token) {
      return res.send({
        status: 0,
        message: "Token not found in cookies"
      });
    }
    
    let decoded = jwt.verify(req.cookies.token, process.env.SECRET_KEY);
    req.user = decoded;
    next();
  } catch (error) {
    return res.send({
      status: 0,
      error: error.message,
      message: "Invalid Token"
    });
  }
};

async function startServer() {
  try {
    await connectToDatabase();
    
    app.listen(port, () => {
      console.log(`Server is Successfully Running on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();



