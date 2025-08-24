import {client} from "../dbConfig.js"
import { ObjectId } from "mongodb"
const mydb= client.db("Ecommerce")
const Products=mydb.collection("products")

export const add = async(req,res)=>{
    const product={
        productName:req.body.productName,
        description:req.body.description,
        price:req.body.price,
        createdAt: Date.now()
    }

    const response=await Products.insertOne(product)
    if(response){
        return res.send ("Product Added Successfully")
    }
    else{
        return ("Sorry! Something was Wrong")
    }
}

export const get =async(req,res)=>{
    const allproduct=Products.find()
    const response=await allproduct.toArray()
    if(response.length>0){
        return res.send(response)
    }
    else{
        return res.send("Something went Wrong!")
    }
}

export const updated =async(req,res)=>{
    const resultUpadted=await Products.updateOne({_id: new ObjectId(req.params.id)},{$set:{productName:req.body.productName,description:req.body.description,price:req.body.price,}},{})
    if(resultUpadted){
    return res.send("product updated successfully")
  }else{
    return res.send("something went wrong")
  }
}

export const remove = async(req,res)=>{
    const productId=new ObjectId(req.params.id)
    const deleteProduct=await Products.deleteOne({_id:productId})
    if(deleteProduct){
        return res.send("Product Deleted Successfully!")
    }
    else{
        return res.send("Something Went Wrong! Please Try Again.")
    }
}
