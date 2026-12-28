export function decodeBase32(text){
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', clean=String(text).trim().toUpperCase().replace(/=+$/,'');
  if(!/^[A-Z2-7]+$/.test(clean))throw Error('Invalid TOTP configuration');
  let acc=0,bits=0;const bytes=[];
  for(const c of clean){acc=(acc<<5)|alphabet.indexOf(c);bits+=5;if(bits>=8){bits-=8;bytes.push((acc>>bits)&255);acc&=(1<<bits)-1;}}
  if(bytes.length<20)throw Error('TOTP seed must use at least 160 random bits');
  return Uint8Array.from(bytes);
}
export async function totp(seed,counter,digits=6){
  const key=await crypto.subtle.importKey('raw',seed,{name:'HMAC',hash:'SHA-1'},false,['sign']);
  const buf=new ArrayBuffer(8);new DataView(buf).setBigUint64(0,BigInt(counter),false);
  const h=new Uint8Array(await crypto.subtle.sign('HMAC',key,buf));const i=h[h.length-1]&15;
  const value=((h[i]&127)<<24)|(h[i+1]<<16)|(h[i+2]<<8)|h[i+3];
  return String(value%10**digits).padStart(digits,'0');
}
export async function matchCounter(seed,code,now=Date.now()){
  if(!/^\d{6}$/.test(code))return null;
  const counter=Math.floor(now/30000);let match=null;
  for(const candidate of [counter-1,counter,counter+1]){if(candidate<0)continue;const expected=await totp(seed,candidate);let diff=0;for(let i=0;i<6;i++)diff|=expected.charCodeAt(i)^code.charCodeAt(i);if(diff===0)match=candidate;}
  return match;
}
