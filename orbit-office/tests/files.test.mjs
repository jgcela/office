import test from 'node:test';
import assert from 'node:assert/strict';
import {strToU8,zipSync} from 'fflate';
import {MAX_FILES,accepted,classify,decodeText,selectFiles} from '../lib/files.mjs';
import {officeText} from '../lib/doc-text.mjs';
import {AiError,complete,errorCode,messages,provider} from '../lib/ai.mjs';
const zip=files=>zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(v)])));
const file=(id,size=1)=>({id,name:id,type:'text/plain',size});

test('files are recognised by type, and by extension when the system gives no type',()=>{
 assert.equal(classify('a.PDF').type,'application/pdf');assert.equal(classify('a.heic').kind,'image');
 assert.equal(classify('voice.m4a','audio/x-m4a').type,'audio/mp4');assert.equal(classify('a.docx','application/zip').kind,'office');
 assert.equal(classify('old.doc','application/msword').kind,'legacy');
 // El sistema toma .ts por vídeo; es código.
 assert.equal(classify('app.ts','video/mp2t').kind,'text');assert.equal(classify('logo.svg','image/svg+xml').kind,'text');
 assert.ok(accepted('text/plain'));assert.ok(!accepted('text/html'));
});
test('text is read in the usual encodings and binaries are refused',()=>{
 assert.equal(decodeText(strToU8('añil')),'añil');assert.equal(decodeText(Uint8Array.of(0x61,0xf1,0x6f)),'año');
 assert.equal(decodeText(Uint8Array.of(0xff,0xfe,0x68,0,0x69,0)),'hi');assert.equal(decodeText(Uint8Array.of(0x50,0x4b,3,4,0,0)),null);
});
test('Word: paragraphs, tables and entities',()=>{
 const p=t=>`<w:p><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`,cell=t=>`<w:tc><w:tcPr/>${p(t)}</w:tc>`;
 const bytes=zip({'word/document.xml':`<w:document><w:body>${p('Tom &amp; Ana')}<w:tbl><w:tblPr/><w:tr>${cell('Item')}${cell('Price')}</w:tr><w:tr>${cell('Tea')}${cell('2')}</w:tr></w:tbl>${p('End')}</w:body></w:document>`});
 assert.equal(officeText(bytes,'docx'),'Tom & Ana\nItem\tPrice\nTea\t2\nEnd');
});
test('Excel: sheet names, gaps, shared text and dates',()=>{
 const bytes=zip({
  'xl/workbook.xml':'<workbook><sheets><sheet name="Sales" sheetId="1" r:id="rId1"/><sheet name="Old" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Target="/xl/worksheets/sheet2.xml" Id="rId2"/></Relationships>',
  'xl/sharedStrings.xml':'<sst><si><t>Day</t></si><si><r><t>To</t></r><r><t>tal</t></r></si></sst>',
  'xl/styles.xml':'<styleSheet><numFmts><numFmt numFmtId="164" formatCode="[Red]#,##0"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="164"/><xf numFmtId="165"/></cellXfs></styleSheet>',
  'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"><c r="A2" s="1"><v>46023</v></c><c r="B2" s="2"/><c r="C2" s="2"><f>1+1</f><v>2</v></c></row><row r="3"><c r="A3" s="3"><v>46024.5</v></c></row></sheetData></worksheet>',
  'xl/worksheets/sheet2.xml':'<worksheet><sheetData/></worksheet>'});
 assert.equal(officeText(bytes,'xlsx'),'[Sheet Sales]\nDay\t\tTotal\n2026-01-01\t\t2\n2026-01-02 12:00\n\n[Sheet Old, hidden]\n');
});
test('PowerPoint: slides in order',()=>{
 const slide=t=>`<p:sld><p:txBody><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:txBody></p:sld>`;
 assert.equal(officeText(zip({'ppt/slides/slide10.xml':slide('Ten'),'ppt/slides/slide2.xml':slide('Two')}),'pptx'),'[Slide 1]\nTwo\n\n[Slide 2]\nTen');
});
test('the current files go first, then recent ones; the rest are declared as left out',()=>{
 const history=[{files:[file('old',5)]},{text:'x'},{files:[file('recent',5)]}];
 const {send,left}=selectFiles([file('now',5)],history,10);
 assert.deepEqual(send.map(f=>[f.id,!!f.earlier]),[['now',false],['recent',true]]);assert.deepEqual(left.map(f=>f.id),['old']);
 assert.deepEqual(selectFiles([],history,10,f=>f.id!=='recent').send.map(f=>f.id),['old']);
 assert.deepEqual(selectFiles([],[{files:[{...file('bad'),rejected:true}]}]).left.map(f=>f.id),['bad']);
 assert.equal(selectFiles(Array.from({length:12},(_,i)=>file('f'+i)),[]).send.length,MAX_FILES);
});
test('files reach the model in the format of each provider',()=>{
 const request={mode:'chat',input:'',lang:'en',agent:{name:'Vera',role:'QA',memory:[],messages:[{role:'user',text:'hi',files:[{id:'1',name:'a.pdf'}]}]},missing:['b.pdf']};
 const pdf={name:'a.pdf',type:'application/pdf',note:'',data:Buffer.from('x')},text={name:'n.txt',type:'text/plain',note:'cut',data:Buffer.from('añil')};
 const gemini=provider({GEMINI_API_KEY:'k'}),custom=provider({AI_BASE_URL:'https://x.test',AI_API_KEY:'a',AI_MODEL:'m'});
 const parts=messages(gemini,request,[pdf,text])[1].content;
 assert.equal(parts[2].image_url.url,'data:application/pdf;base64,eA==');assert.equal(parts[4].text,'añil');assert.match(parts[3].text,/n\.txt.*cut/);
 const context=JSON.parse(parts[0].text);assert.deepEqual(context.history[0].files,['a.pdf']);assert.deepEqual(context.filesNotIncluded,['b.pdf']);assert.ok(context.input);
 assert.equal(messages(custom,request,[pdf])[1].content[2].file.filename,'a.pdf');
 assert.throws(()=>messages(custom,request,[{...pdf,type:'audio/mpeg'}]),e=>e instanceof AiError&&e.code==='file');
 assert.equal(typeof messages(gemini,{...request,input:'hi'})[1].content,'string');
});
test('a file the provider refuses has its own message',async()=>{
 assert.equal(errorCode(400,'bad',true),'file');assert.equal(errorCode(400,'API key not valid',true),'key');
 await assert.rejects(complete(provider({GEMINI_API_KEY:'k'}),[{role:'user',content:[]}],{fetch:async()=>new Response('{}',{status:400})}),e=>e.code==='file');
});
