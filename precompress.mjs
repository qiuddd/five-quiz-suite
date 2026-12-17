import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {brotliCompressSync,gzipSync,constants} from 'node:zlib';

// Only public build output is encoded. All variants decompress to the same bytes.
function compress(dir){
 for(const item of readdirSync(dir,{withFileTypes:true})){
  const file=join(dir,item.name);
  if(item.isDirectory()){compress(file);continue;}
  if(!item.isFile()||!/[.](?:html|css|js|svg)$/.test(file))continue;
  const source=readFileSync(file);
  const variants={
   br:brotliCompressSync(source,{params:{[constants.BROTLI_PARAM_QUALITY]:9}}),
   gz:gzipSync(source,{level:9})
  };
  for(const [suffix,bytes] of Object.entries(variants)){
   if(bytes.length<source.length)writeFileSync(file+'.'+suffix,bytes);
  }
 }
}
compress('dist');

