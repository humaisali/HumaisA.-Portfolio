import {createContext,useContext,useEffect,useState,useCallback,useRef} from 'react';
import {defaultPortfolio} from '../../server/shared/portfolio.js';
import {request} from '../admin/api';
const Context=createContext(null);
export function PortfolioProvider({children}){
 const [data,setData]=useState(defaultPortfolio);
 const [ready,setReady]=useState(false);
 const revision=useRef(-1);
 const refresh=useCallback(async()=>{
   try{
     const result=await request('GET','/portfolio');
     if(result.revision>=revision.current){
       revision.current=result.revision;
       setData(result.data);
     }
   }catch{/* Preserve the last usable public content during an outage. */}
   finally{setReady(true);}
 },[]);
 useEffect(()=>{refresh();const timer=setInterval(refresh,30000);const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('portfolio-content'):null;if(channel)channel.onmessage=refresh;window.addEventListener('focus',refresh);window.addEventListener('portfolio-updated',refresh);return()=>{clearInterval(timer);channel?.close();window.removeEventListener('focus',refresh);window.removeEventListener('portfolio-updated',refresh);};},[refresh]);
 return <Context.Provider value={{...data,ready,refresh}}>{children}</Context.Provider>;
}
export const usePortfolio=()=>useContext(Context);
export function announceSave(){window.dispatchEvent(new Event('portfolio-updated'));if(typeof BroadcastChannel!=='undefined'){const channel=new BroadcastChannel('portfolio-content');channel.postMessage('saved');channel.close();}}
