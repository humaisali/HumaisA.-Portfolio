const configured = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
export const API_BASE = configured.endsWith('/api') ? configured : `${configured}/api`;
export async function request(method, path, body, authenticated = false) {
 const headers = body === undefined ? {} : { 'Content-Type':'application/json' };
 if(authenticated){const token=localStorage.getItem('admin_token');if(token)headers.Authorization=`Bearer ${token}`;}
 let res;
 try{res=await fetch(`${API_BASE}${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(30000)});}
 catch {throw new Error('Cannot reach the portfolio server. Please try again or check the API configuration.');}
 const data=await res.json().catch(()=>{throw new Error('The API returned an invalid response. Check the server URL.');});
 if(!res.ok){const error=new Error(data.message||'Request failed');error.status=res.status;if(authenticated&&res.status===401)window.dispatchEvent(new Event('admin-session-expired'));throw error;}
 return data;
}
export const api={
 login:body=>request('POST','/auth/login',body),verify:()=>request('GET','/auth/verify',undefined,true),
 getStats:()=>request('GET','/stats',undefined,true),health:()=>request('GET','/health'),
 getPortfolio:()=>request('GET','/portfolio/admin',undefined,true),
 saveSection:(section,value,revision)=>request('PUT',`/portfolio/${section}`,{value,revision},true),
 getMessages:()=>request('GET','/messages',undefined,true),
 markRead:id=>request('PATCH',`/messages/${id}/read`,undefined,true),
 markReplied:id=>request('PATCH',`/messages/${id}/replied`,undefined,true),
 deleteMessage:id=>request('DELETE',`/messages/${id}`,undefined,true),
 getMessageStats:()=>request('GET','/messages/stats',undefined,true)
};
