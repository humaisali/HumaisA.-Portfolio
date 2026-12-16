import express from 'express';
import cors from 'cors';
import {mountHealthRoutes, requireDatabase, startDatabase} from './database.js';
import dotenv from 'dotenv';
import {fileURLToPath} from 'node:url';
import authRoutes from './routes/auth.js';
import portfolioRoutes,{readPortfolio} from './routes/portfolio.js';
import messagesRoutes from './routes/messages.js';
import Message from './models/Message.js';
import {authMiddleware} from './middleware/auth.js';
import {initializePortfolio} from './initializePortfolio.js';
import {publicPortfolio} from '../shared/portfolio.js';
import {portfolioReply} from './portfolioChat.js';
dotenv.config({path:fileURLToPath(new URL('./.env',import.meta.url))});
export const app=express();
app.disable('x-powered-by');
app.use(cors({origin:['http://localhost:5173','http://127.0.0.1:5173','http://localhost:4173','http://127.0.0.1:4173','https://engineerhumais.vercel.app','https://humaissoftneer.vercel.app',...(process.env.CLIENT_ORIGINS||'').split(',').map(origin=>origin.trim()).filter(Boolean)]}));
app.use(express.json({limit:'2mb'}));
// Bound public submissions and login attempts without retaining an unbounded IP map.
const attempts=new Map();
app.use((req,res,next)=>{
 const requestPath=req.path.toLowerCase().replace(/\/+$/,'');
 const path=requestPath==='/auth/login'?'/api/auth/login':requestPath;
 if(req.method!=='POST'||!['/api/auth/login','/api/messages','/api/chat'].includes(path))return next();
 const now=Date.now();for(const [key,value] of attempts)if(value.until<now)attempts.delete(key);
 const key=req.ip+path;const entry=attempts.get(key)||{count:0,until:now+60000};entry.count++;attempts.set(key,entry);
 if(entry.count>20)return res.status(429).json({message:'Too many requests. Please wait a minute.'});next();
});
// Older dashboard bundles request /auth directly on the Render server.
app.use(['/api/auth','/auth'],authRoutes);
mountHealthRoutes(app);
app.get('/', (req, res) => res.json({message: 'Humais Portfolio API is running'}));
app.use('/api', requireDatabase);
app.use('/api/portfolio',portfolioRoutes);
app.use('/api/messages',messagesRoutes);
// Keep the existing public read URLs backed by the same content as the editor.
for (const [path, section] of Object.entries({personal:'personalInfo', skills:'skills', experience:'experience', projects:'projects'})) {
 app.get(`/api/${path}`, async (req, res, next) => {
   try {
     const doc = await readPortfolio();
     res.json(publicPortfolio(doc.data)[section]);
   } catch (error) { next(error); }
 });
}
app.get('/api/stats',authMiddleware,async(req,res,next)=>{try{
 const [doc,messages,unread]=await Promise.all([readPortfolio(),Message.countDocuments(),Message.countDocuments({read:false})]);
 res.json({projects:doc.data.projects.length,skills:doc.data.skills.length,experience:doc.data.experience.length,messages,unread});
}catch(e){next(e);}});
app.post('/api/chat',async(req,res,next)=>{try{
 const history=req.body.messages;
 if(!Array.isArray(history)||history.length>30||history.some(m=>!['assistant','user'].includes(m?.role)||typeof m.content!=='string'||m.content.length>4000)||history.at(-1)?.role!=='user'||!history.at(-1).content.trim())return res.status(400).json({message:'Invalid conversation'});
 const doc=await readPortfolio();
 if(!doc.data.site.visibility.chatbot)return res.status(503).json({message:'The assistant is unavailable. Please use the contact form.'});
 res.json({reply:await portfolioReply(history,publicPortfolio(doc.data))});
}catch(e){next(e);}});
app.use((req,res)=>res.status(404).json({message:'API route not found'}));
app.use((err,req,res,next)=>{res.status(err.status===413?413:500).json({message:err.status===413?'Content is too large.':'The server could not complete the request. Please try again.'});});
if(process.env.NODE_ENV!=='test'){
 const server = app.listen(process.env.PORT || 5000, '0.0.0.0', () => {
   console.info(`Portfolio API listening on port ${server.address().port}`);
   void startDatabase(initializePortfolio);
 });
}
