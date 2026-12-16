import express from 'express';
import PortfolioContent from '../models/PortfolioContent.js';
import {authMiddleware} from '../middleware/auth.js';
import {hydratePortfolio,validateSection,publicPortfolio} from '../../shared/portfolio.js';
export async function readPortfolio() {
  const doc = await PortfolioContent.findById('main').lean();
  return { ...doc, data: hydratePortfolio(doc.data) };
}
const router=express.Router();
router.get('/',async(req,res,next)=>{try{const doc=await readPortfolio();res.set('Cache-Control','no-store').json({data:publicPortfolio(doc.data),revision:doc.revision});}catch(e){next(e);}});
router.get('/admin',authMiddleware,async(req,res,next)=>{try{const doc=await readPortfolio();res.set('Cache-Control','no-store').json({data:doc.data,revision:doc.revision});}catch(e){next(e);}});
router.put('/:section',authMiddleware,async(req,res,next)=>{
  let value; try{value=validateSection(req.params.section,req.body.value);if(!Number.isInteger(req.body.revision))throw new Error('A revision is required');}catch(e){return res.status(400).json({message:e.message});}
  try{
    const doc=await PortfolioContent.findOneAndUpdate({_id:'main',revision:req.body.revision},{$set:{['data.'+req.params.section]:value},$inc:{revision:1}},{new:true,writeConcern:{w:'majority'}}).lean();
    if(!doc)return res.status(409).json({message:'Content changed in another session. Reload the saved content before editing again. Your unsaved draft is still here.'});
    res.json({data:hydratePortfolio(doc.data),revision:doc.revision});
  }catch(e){next(e);}
});
export default router;
