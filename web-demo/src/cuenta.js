const prefijo='margen-cuenta:v1:';
const enc=new TextEncoder(), dec=new TextDecoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
export function normalizar(a){const n=a.normalize('NFKC').trim().toLowerCase();if(!/^[\p{L}\p{N}._-]{3,24}$/u.test(n))throw Error('Usa un alias de 3 a 24 caracteres, sin correo.');return n;}
function password(p,a){if(p.length<12||p.length>128||!/[a-z]/i.test(p)||!/\d/.test(p)||p.toLowerCase().includes(a)||['password1234','contrasena123','123456789abc'].includes(p.toLowerCase()))throw Error('Usa 12 a 128 caracteres con letras y números; evita contraseñas comunes y tu alias.');}
export function servicio(storage=globalThis.localStorage,crypto=globalThis.crypto){
 if(!storage||!crypto?.subtle)throw Error('El almacenamiento o el cifrado no están disponibles. Usa HTTPS o localhost.');
 try{const k='margen-prueba:'+crypto.randomUUID();storage.setItem(k,'1');storage.removeItem(k);}catch{throw Error('El almacenamiento local no está disponible.');}
 const id=async a=>b64(await crypto.subtle.digest('SHA-256',enc.encode(a)));
 const derive=async(p,s)=>crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:600000,hash:'SHA-256'},await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const read=k=>{let r;try{r=JSON.parse(storage.getItem(k));if(!r||r.v!==1||r.iter!==600000||!Number.isSafeInteger(r.rev)||r.rev<1||typeof r.salt!=='string'||typeof r.iv!=='string'||typeof r.cipher!=='string'||bytes(r.salt).length!==16||bytes(r.iv).length!==12||bytes(r.cipher).length<16)throw Error();}catch{throw Error('Registro dañado. Conserva el original y crea un perfil con otro alias.');}return r;};
 const encrypt=async(s,data,rev)=>{const iv=crypto.getRandomValues(new Uint8Array(12));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(`${s.id}|1|${rev}`)},s.key,enc.encode(JSON.stringify(data)));return JSON.stringify({v:1,iter:600000,rev,salt:s.salt,iv:b64(iv),cipher:b64(cipher)});};
 return {
 async alta(alias,pass){const a=normalizar(alias);password(pass,a);const ident=await id(a), k=prefijo+ident;if(storage.getItem(k)!==null)throw Error('Ese alias ya existe en este dispositivo.');const salt=crypto.getRandomValues(new Uint8Array(16)),s={id:ident,alias:a,key:await derive(pass,salt),salt:b64(salt),rev:1,data:null};const record=await encrypt(s,null,1);if(storage.getItem(k)!==null)throw Error('Ese alias ya existe en este dispositivo.');storage.setItem(k,record);return s;},
 async ingreso(alias,pass){let a;try{a=normalizar(alias);}catch{throw Error('Alias o contraseña incorrectos.');}const ident=await id(a),k=prefijo+ident;if(storage.getItem(k)===null)throw Error('Alias o contraseña incorrectos.');const r=read(k),key=await derive(pass,bytes(r.salt));let data;try{data=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(r.iv),additionalData:enc.encode(`${ident}|1|${r.rev}`)},key,bytes(r.cipher))));}catch{throw Error('Alias o contraseña incorrectos o registro dañado.');}return {id:ident,alias:a,key,salt:r.salt,rev:r.rev,data};},
 async guardar(s,data){const k=prefijo+s.id;const r=read(k);if(r.rev!==s.rev)throw Error('La cuenta cambió en otra pestaña. Cierra sesión e ingresa de nuevo.');const next=s.rev+1,record=await encrypt(s,data,next);if(read(k).rev!==s.rev)throw Error('La cuenta cambió en otra pestaña. Cierra sesión e ingresa de nuevo.');storage.setItem(k,record);s.rev=next;s.data=data;},
 borrar(s,alias){if(normalizar(alias)!==s.alias)throw Error('El alias no coincide.');const k=prefijo+s.id;if(read(k).rev!==s.rev)throw Error('La cuenta cambió en otra pestaña.');storage.removeItem(k);}, clave:s=>prefijo+s.id
 };
}
