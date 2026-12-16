import express from 'express';
import jwt from 'jsonwebtoken';
import {matches,credentialVersion} from '../credentials.js';
import {authMiddleware} from '../middleware/auth.js';
const router=express.Router();
router.post('/login',(req,res)=>{
 if(!process.env.ADMIN_USERNAME||!process.env.ADMIN_PASSWORD||!process.env.JWT_SECRET)return res.status(503).json({message:'Admin credentials are not configured on the server.'});
 if(!matches(req.body.username,process.env.ADMIN_USERNAME)||!matches(req.body.password,process.env.ADMIN_PASSWORD))return res.status(401).json({message:'Invalid credentials'});
 const username=process.env.ADMIN_USERNAME;
 res.json({token:jwt.sign({username,role:'admin',version:credentialVersion()},process.env.JWT_SECRET,{expiresIn:'12h'}),username});
});
router.get('/verify',authMiddleware,(req,res)=>res.json({valid:true,username:req.admin.username}));
export default router;
