import jwt from 'jsonwebtoken';
import {credentialVersion} from '../credentials.js';
export function authMiddleware(req,res,next){
 try{
  const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):'';
  const decoded=jwt.verify(token,process.env.JWT_SECRET);
  if(decoded.role!=='admin'||decoded.version!==credentialVersion()||decoded.username!==process.env.ADMIN_USERNAME)throw new Error('Revoked token');
  req.admin=decoded;next();
 }catch{res.status(401).json({message:'Your session expired. Please sign in again.'});}
}
