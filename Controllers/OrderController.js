import { client } from "../dbConfig.js";
import { ObjectId } from "mongodb";

const mydb = client.db("Ecommerce");
const Orders = mydb.collection("orders");


export const add = async (req, res) => {
  try {
    const {
      userName,
      email,
      phone,
      totalAmount,
      products,
      address
    } = req.body;

    // Validate required fields
    if (!userName || !email || !phone || !totalAmount || !products || !address) {
      return res.status(400).json({ 
        success: false, 
        message: "Missing required fields" 
      });
    }

    const order = {
      userName,
      email,
      phone,
      address,
      totalAmount,
      products,
      orderDate: new Date(),
      status: "Not Received",
      deliveryStatus: "Pending",
      createdAt: Date.now()
    };

    const response = await Orders.insertOne(order);
    
    if (response.insertedId) {
      // Return JSON response with the created order data
      return res.json({
        success: true,
        message: "Order Added Successfully",
        order: {
          orderId: response.insertedId,
          ...order
        }
      });
    } else {
      return res.status(500).json({ 
        success: false, 
        message: "Sorry! Something went wrong" 
      });
    }
  } catch (error) {
    console.error(error);
    return res.status(500).json({ 
      success: false, 
      message: "Server error" 
    });
  }
};


export const getUserOrders = async (req, res) => {
  try {
    // Get email from query parameter instead of params
    const { email } = req.query;
    
    if (!email) {
      return res.status(400).send("Email parameter is required");
    }
    
    const orders = await Orders.find({ email }).toArray();
    
    // Format the response
    const formattedOrders = orders.map(order => ({
      orderId: order._id,
      orderDate: order.orderDate,
      totalAmount: order.totalAmount,
      products: order.products,
      status: order.status,
      deliveryStatus: order.deliveryStatus
    }));
    
    return res.json(formattedOrders);
  } catch (error) {
    console.error(error);
    return res.status(500).send("Server error");
  }
};

// Get all orders for admin
export const getAllOrders = async (req, res) => {
  try {
    const orders = await Orders.find({}).toArray();
    
    // Format the response
    const formattedOrders = orders.map(order => ({
      orderId: order._id,
      userName: order.userName,
      email: order.email,
      phone: order.phone,
      address: order.address,
      orderDate: order.orderDate,
      totalAmount: order.totalAmount,
      products: order.products,
      status: order.status,
      deliveryStatus: order.deliveryStatus
    }));
    
    return res.json(formattedOrders);
  } catch (error) {
    console.error(error);
    return res.status(500).send("Server error");
  }
};

// Update order status (for admin)
export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    
    // Validate status
    const validStatuses = ["Not Received", "Received"];
    if (!validStatuses.includes(status)) {
      return res.status(400).send("Invalid status");
    }
    
    const result = await Orders.updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { status } }
    );
    
    if (result.modifiedCount === 1) {
      return res.send("Order status updated successfully");
    } else {
      return res.status(404).send("Order not found");
    }
  } catch (error) {
    console.error(error);
    return res.status(500).send("Server error");
  }
};

// Update delivery status (for admin)
export const updateDeliveryStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { deliveryStatus } = req.body;
    
    // Validate delivery status
    const validDeliveryStatuses = ["Pending", "Shipped", "Delivered"];
    if (!validDeliveryStatuses.includes(deliveryStatus)) {
      return res.status(400).send("Invalid delivery status");
    }
    
    const result = await Orders.updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { deliveryStatus } }
    );
    
    if (result.modifiedCount === 1) {
      return res.send("Delivery status updated successfully");
    } else {
      return res.status(404).send("Order not found");
    }
  } catch (error) {
    console.error(error);
    return res.status(500).send("Server error");
  }
};