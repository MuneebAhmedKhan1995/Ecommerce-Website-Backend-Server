import express from "express";
import productRoutes from "./Routes/productRoutes.js"
import orderRoutes from "./Routes/OrderRoutes.js"
import authRoutes from "./Routes/authRoutes.js"
import categoriesRoutes from "./Routes/CatagoriesRoutes.js" 
import { connectToDatabase } from "./dbConfig.js";
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from "cookie-parser";
import jwt from 'jsonwebtoken'

const app = express();
const port = process.env.PORT || 3001;

const corsOptions = {
  origin: ['http://localhost:5173','http://127.0.0.1:5173','http://localhost:5174'
    ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie']
};

app.use(cors(corsOptions));
app.use(express.json());
dotenv.config()
app.use(cookieParser());

// Auth routes should be first and not protected
app.use(authRoutes)


const authenticateAdmin = (req, res, next) => {
  try {
    let token;
    
    // Check Authorization header first
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } 
    // Then check cookies
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    // Also check for token in query string (for debugging)
    else if (req.query && req.query.token) {
      token = req.query.token;
    }
    
    console.log('Token received:', token ? 'Yes' : 'No');
    
    if (!token) {
      return res.status(401).json({
        status: 0,
        message: "Token not found. Please login as admin."
      });
    }
    
    let decoded = jwt.verify(token, process.env.SECRET_KEY);
    
    console.log('Decoded token:', decoded);
    
    // FIXED: More explicit admin check
    const isAdminUser = (
      decoded.isAdmin === true ||
      decoded.isAdmin === 'true' ||
      decoded.role === 'admin'
    );
    
    if (!isAdminUser) {
      return res.status(403).json({
        status: 0,
        message: "Access denied. Admin privileges required"
      });
    }
    
    req.user = decoded;
    next();
  } catch (error) {
    console.error('Token verification error:', error.message);
    return res.status(401).json({
      status: 0,
      error: error.message,
      message: "Invalid Token. Please login again."
    });
  }
};

const authenticateUser = (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } 
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    
    if (!token) {
      // Allow public access if no token
      return next();
    }
    
    let decoded = jwt.verify(token, process.env.SECRET_KEY);
    req.user = decoded;
    next();
  } catch (error) {
    // Allow public access even if token is invalid
    console.log('User token invalid, but allowing public access');
    return next();
  }
};

// Admin routes (require admin authentication)
app.use('/admin/products', authenticateAdmin, productRoutes);
app.use('/admin/categories', authenticateAdmin, categoriesRoutes);

// Public/user routes (no admin authentication required)
app.use('/products', authenticateUser, productRoutes);
app.use('/categories', authenticateUser, categoriesRoutes);
app.use('/orders', authenticateUser, orderRoutes);
// app.use('/', authenticateUser, orderRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Debug endpoint to check tokens
app.get('/debug/token', authenticateAdmin, (req, res) => {
  res.json({ 
    status: 1, 
    message: 'Token is valid', 
    user: req.user 
  });
});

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





