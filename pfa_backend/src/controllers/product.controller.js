import * as productService from "../services/product.service.js";


export const createProduct=async(req,res)=>{
        const product =await productService.createProduct(req.body);
        res.status(201).json(product);
    };
export const getProducts=async(req,res)=>{
    const products = await productService.getAllproducts(); 
    res.status(200).json(products);
    };
export const getProduct=async(req,res)=>{
    try{
        const product= await productService.getProductById(req.params.id);
        if(!product)return res.status(404).json({message:"Product not found"});
        res.status(200).json(product);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const updateProductController=async(req,res)=>{
    try{
        const product=await productService.updateProduct(req.params.id,req.body);
        if(!product)return res.status(404).json({message:"Product not found"});
        res.status(200).json(product);
    }catch(err){
        res.status(500).json({message:err.message});
    }
};
export const deleteProductController=async(req,res)=>{
    try{
        const product=await productService.deleteProduct(req.params.id);
        if(!product)res.status(404).json({message:"Product not found"});
        res.status(204).send();
    }catch(err){
        res.status(500).json({message:err.message});
    }
};