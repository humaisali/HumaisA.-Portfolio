import {createHash,timingSafeEqual} from 'node:crypto';
export const credentialVersion=()=>createHash('sha256').update(`${process.env.ADMIN_USERNAME}:${process.env.ADMIN_PASSWORD}`).digest('hex');
export function matches(a,b){return typeof a==='string'&&typeof b==='string'&&Boolean(b)&&timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());}
