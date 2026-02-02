import Product from "../models/Product.js";
export const createProduct=(data)=>{
    return Product.create(data);
};
export const getAllproducts=()=>{
    return Product.find();
};
export const getProductById=(id)=>{
    return Product.findById(id);
};
export const updateProduct=(id,data)=>{
    return Product.findByIdAndUpdate(id,data,{new:true});
};
export const deleteProduct=(id)=>{
    return Product.findByIdAndDelete(id);
};