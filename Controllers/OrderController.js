import {client} from "../dbConfig.js"
const mydb= client.db("Ecommerce")
const Orders=mydb.collection("orders")

export const add = async(req,res)=>{
    const catagory={
        usertName:req.body.userName,
        address:req.body.address,
        phone:req.body.phone,
        createdAt: Date.now()
    }

    const response=await Orders.insertOne(catagory)
    if(response){
        return res.send ("Order Added Successfully")
    }
    else{
        return ("Sorry! Something was Wrong")
    }
}