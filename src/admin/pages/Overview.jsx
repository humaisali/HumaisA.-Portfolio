import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from '../api';
export default function Overview(){
 const [data,setData]=useState(null),[error,setError]=useState('');
 useEffect(()=>{Promise.all([api.getStats(),api.health()]).then(([stats,health])=>setData({stats,health})).catch(e=>setError(e.message));},[]);
 return <div className="content-editor"><h1>Dashboard overview</h1><p>Manage your portfolio content from one place.</p>{error?<p role="alert" className="content-error">{error}</p>:!data?<p role="status">Checking your server…</p>:<><div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">{Object.entries(data.stats).map(([key,value])=><div key={key} className="content-group"><p className="text-3xl text-white font-bold">{value}</p><p className="text-[#9da9b8] capitalize mt-2">{key}</p></div>)}</div><p>API: {data.health.status} · Database: {data.health.db}</p></>}<div className="content-actions"><Link className="project-button" to="/admin/projects">Edit projects & case studies</Link><Link className="project-button" to="/admin/site">Edit site settings</Link><Link className="project-button" to="/admin/messages">Open inbox</Link></div></div>;
}
