import {client} from "../dbConfig.js"
import { ObjectId } from "mongodb"
const mydb= client.db("Ecommerce")
const Catagories=mydb.collection("catagories")

export const add = async(req,res)=>{
    const catagory={
        name:req.body.name,
        imageUrl:req.body.imageUrl,
        createdAt: Date.now()
    }

    const response=await Catagories.insertOne(catagory)
    if(response){
        return res.send ("Catagory Added Successfully")
    }
    else{
        return ("Sorry! Something was Wrong")
    }
}

export const get = async(req,res)=>{
    const allcatagories=Catagories.find()
    const response=await allcatagories.toArray()
    if(response.length>0){
        return res.send(response)
    }
    else{
        return res.send("Something went Wrong!")
    }
}

export const remove =async(req,res)=>{
    const catagoriesId=new ObjectId(req.params.id)
    const deleteCatagory=await Catagories.deleteOne({_id:catagoriesId})
    if(deleteCatagory){
        return res.send("Catagory Deleted Successfully!")
    }
    else{
        return res.send("Something Went Wrong! Please Try Again.")
    }
}

export const upadated = async(req,res)=>{
    const resultUpadted=await Catagories.updateOne({_id: new ObjectId(req.params.id)},{$set:{name:req.body.name,image:req.body.imageUrl}},{})
    if(resultUpadted){
    return res.send("Catagories updated successfully")
  }else{
    return res.send("something went wrong")
  }
}

export default Catagories

