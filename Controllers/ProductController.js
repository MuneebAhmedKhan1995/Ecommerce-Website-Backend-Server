import { client } from "../dbConfig.js"
import { ObjectId } from "mongodb"
const mydb = client.db("Ecommerce")
const Products = mydb.collection("products")
import Catagories from './CatagoryController.js'

export const add = async (req, res) => {
    try {
        const product = {
            productName: req.body.productName,
            category: req.body.category,
            price: req.body.price,
            imageUrl: req.body.imageUrl,
            description: req.body.description,
            stock: req.body.stock || 0,
            createdAt: new Date() // ✅ Better to use Date object
        }

        const response = await Products.insertOne(product);
        
        if (response.acknowledged && response.insertedId) {
            // ✅ Return the complete product with generated ID
            const createdProduct = {
                _id: response.insertedId, // ✅ MongoDB generated ID
                ...product
            };
            
            return res.status(201).json(createdProduct); // ✅ Return actual product data
        }
        else {
            return res.status(400).json({ message: "Sorry! Something went wrong" });
        }
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
}

export const get = async (req, res) => {
    const allproduct = Products.find()
    const response = await allproduct.toArray()
    if (response.length > 0) {
        return res.send(response)
    }
    else {
        return res.send("Something went Wrong!")
    }
}


export const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params; // Get category ID from URL
    
    if (!categoryId) {
      return res.status(400).json({ error: "Category ID is required" });
    }

    

    // First, find the category by ID to get its name
    let category;
    try {
      category = await Catagories.findOne({ 
        _id: new ObjectId(categoryId) 
      });
    } catch (error) {
      // If ObjectId fails, try finding by string ID
      category = await Catagories.findOne({ 
        _id: categoryId 
      });
    }

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    

    // Now find products that have this category name
    const products = await Products.find({
      category: category.name
    }).toArray();

    
    
    return res.json(products);
    
  } catch (error) {
    console.error("Error fetching products:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};


export const updated = async (req, res) => {
  try {
    const { id } = req.params;
    const { productName, category, price, imageUrl, description, stock } = req.body;

    // ✅ Validate required fields
    if (!productName || !price) {
      return res.status(400).json({ message: "Product name and price are required" });
    }

    // ✅ Validate ObjectId format
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const updateData = {
      productName: productName,
      category: category, // ✅ Directly from req.body
      price: parseFloat(price),
      imageUrl: imageUrl || '',
      description: description || '',
      stock: parseInt(stock) || 0,
      updatedAt: new Date() // ✅ Add update timestamp
    };

    const resultUpdated = await Products.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (resultUpdated.modifiedCount > 0) {
      // ✅ Get the updated product to return
      const updatedProduct = await Products.findOne({ _id: new ObjectId(id) });
      return res.status(200).json({
        message: "Product updated successfully",
        product: updatedProduct
      });
    } else {
      return res.status(404).json({ message: "Product not found or no changes made" });
    }
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const remove = async (req, res) => {
    const productId = new ObjectId(req.params.id)
    const deleteProduct = await Products.deleteOne({ _id: productId })
    if (deleteProduct) {
        return res.send("Product Deleted Successfully!")
    }
    else {
        return res.send("Something Went Wrong! Please Try Again.")
    }
}
