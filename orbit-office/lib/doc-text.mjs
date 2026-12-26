// Texto de documentos de Word, Excel y PowerPoint: son ZIP con XML dentro. No se leen las imágenes que contengan.
import {strFromU8,unzipSync} from 'fflate';
const MAX_UNZIPPED=80_000_000;
const names={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
const decode=s=>s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi,(all,hex,dec,name)=>hex?String.fromCodePoint(parseInt(hex,16)):dec?String.fromCodePoint(+dec):names[name]??all);
const attr=(tag,name)=>decode(new RegExp('(?:^|\\s)'+name+'="([^"]*)"').exec(tag)?.[1]??'');
const number=path=>+/(\d+)\.xml$/.exec(path)[1];

function open(bytes,wanted){
 let total=0;
 const entries=unzipSync(bytes,{filter:f=>{if(!wanted.test(f.name))return false;total+=f.originalSize;if(total>MAX_UNZIPPED)throw Error('Document too large');return true}});
 return Object.fromEntries(Object.entries(entries).map(([k,v])=>[k,strFromU8(v)]));
}
// Word y PowerPoint comparten estructura: párrafos (p), fragmentos de texto (t), tabuladores y saltos.
function paragraphs(xml){
 const pieces=xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g,'')
  // Dentro de una tabla, el final de cada celda es un tabulador y no un salto de línea.
  .replace(/<\/w:p>\s*<\/w:tc>|<\/a:p>\s*<\/a:txBody>/g,'<w:tab/>')
  .match(/<[wa]:t(?:\s[^>]*)?>[^<]*|<[wa]:(?:tab|br|cr)(?:\s[^>]*)?\/>|<\/[wa]:(?:p|tr)>/g)||[];
 return pieces.map(x=>/^<\w:t[\s>]/.test(x)?decode(x.slice(x.indexOf('>')+1)):x.includes(':tab')?'\t':'\n').join('').replace(/\t+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
function word(bytes){
 const z=open(bytes,/^word\/(document|footnotes|endnotes)\.xml$/);
 return ['document','footnotes','endnotes'].map(k=>z['word/'+k+'.xml']).filter(Boolean).map(paragraphs).filter(Boolean).join('\n\n');
}
function slides(bytes){
 const z=open(bytes,/^ppt\/(slides\/slide|notesSlides\/notesSlide)\d+\.xml$|^ppt\/slides\/_rels\/slide\d+\.xml\.rels$/);
 return Object.keys(z).filter(k=>/^ppt\/slides\/slide/.test(k)).sort((a,b)=>number(a)-number(b)).map((k,i)=>{
  const notes=/notesSlides\/(notesSlide\d+\.xml)/.exec(z[k.replace('slides/','slides/_rels/')+'.rels']||'')?.[1];
  const said=notes&&z['ppt/notesSlides/'+notes]?paragraphs(z['ppt/notesSlides/'+notes].replace(/<a:fld[\s\S]*?<\/a:fld>/g,'')):'';
  return '[Slide '+(i+1)+']\n'+paragraphs(z[k])+(said?'\n[Notes]\n'+said:'');
 }).join('\n\n');
}
// Excel guarda las fechas como días desde 1900; sin el formato de la celda serían números sin sentido.
function dateStyles(xml=''){
 const custom=Object.fromEntries((xml.match(/<numFmt\s[^>]*>/g)||[]).map(t=>[attr(t,'numFmtId'),attr(t,'formatCode')]));
 const cells=/<cellXfs[\s\S]*?<\/cellXfs>/.exec(xml)?.[0].match(/<xf\s[^>]*>/g)||[];
 return cells.map(t=>{const id=attr(t,'numFmtId');return id in custom?/[dmyhs]/i.test(custom[id].replace(/"[^"]*"|\\.|\[(?![hms]+\])[^\]]*\]/gi,'')):(+id>=14&&+id<=22)||(+id>=45&&+id<=47)});
}
function date(serial,base1904){
 const days=+serial+(base1904?1462:0),iso=new Date(Math.round((days-25569)*86400)*1000).toISOString();
 return days<1?iso.slice(11,19):Number.isInteger(days)?iso.slice(0,10):iso.slice(0,16).replace('T',' ');
}
const column=ref=>[...ref.replace(/\d+/g,'')].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
function sheets(bytes){
 const z=open(bytes,/^xl\/(workbook|sharedStrings|styles|worksheets\/[^/]+)\.xml$|^xl\/_rels\/workbook\.xml\.rels$/);
 const text=xml=>(xml.replace(/<rPh[\s\S]*?<\/rPh>/g,'').match(/<t(?:\s[^>]*)?>[^<]*/g)||[]).map(t=>decode(t.slice(t.indexOf('>')+1))).join('');
 const shared=(z['xl/sharedStrings.xml']?.match(/<si>[\s\S]*?<\/si>|<si\/>/g)||[]).map(text),dates=dateStyles(z['xl/styles.xml']);
 const book=z['xl/workbook.xml']||'',base1904=/date1904="(?:1|true)"/.test(book);
 const paths=Object.fromEntries((z['xl/_rels/workbook.xml.rels']?.match(/<Relationship\s[^>]*>/g)||[]).map(t=>[attr(t,'Id'),attr(t,'Target').replace(/^\/?(?:xl\/)?/,'xl/')]));
 return (book.match(/<sheet\s[^>]*>/g)||[]).map(tag=>{
  const xml=z[paths[attr(tag,'r:id')]]||'';
  const rows=(xml.match(/<row[\s>][\s\S]*?<\/row>/g)||[]).map(row=>{
   const cells=[];
   for(const [,head,body=''] of row.matchAll(/<c((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
    const kind=attr(head,'t'),raw=decode(/<v(?:\s[^>]*)?>([^<]*)/.exec(body)?.[1]??'');
    const value=kind==='s'?shared[+raw]??'':kind==='inlineStr'?text(body):kind==='b'?(raw==='1'?'TRUE':'FALSE'):raw&&(!kind||kind==='n')&&dates[+attr(head,'s')]?date(raw,base1904):raw;
    if(value!=='')cells[attr(head,'r')?column(attr(head,'r')):cells.length]=value.replace(/[\t\r\n]+/g,' ');
   }
   return Array.from(cells,c=>c??'').join('\t');
  }).filter(Boolean);
  return '[Sheet '+attr(tag,'name')+(/state="(?:veryH|h)idden"/.test(tag)?', hidden':'')+']\n'+rows.join('\n');
 }).join('\n\n');
}
export const officeText=(bytes,ext)=>({docx:word,xlsx:sheets,pptx:slides})[ext](bytes);
