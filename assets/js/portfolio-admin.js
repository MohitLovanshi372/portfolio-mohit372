/* Portfolio Studio: owner-authenticated GitHub content editor. No token is persisted. */
(() => {
  'use strict';
  const OWNER = 'MohitLovanshi372';
  const REPO = OWNER + '/portfolio-mohit372';
  const BRANCH = 'main';
  const API = 'https://api.github.com';
  const repoApi = '/repos/' + REPO;
  const allowedPages = new Set(['index.html','portfolio-details.html','service-details.html','starter-page.html','privacy.html','terms.html','404.html']);
  const $ = id => document.getElementById(id);
  const docs = new Map();
  const uploads = new Map();
  const dirty = new Set();
  let token = '', head = '', baseTree = '', page = 'index.html', section = 'home', busy = false, fieldId = 0, epoch = 0;
  const loginScreen = $('login-screen'), editorScreen = $('editor-screen'), fields = $('fields');
  const pageSelect = $('page-select'), search = $('field-search');
  const sectionDefs = [
    ['home','Homepage','Hero headline, rotating roles, background video and poster.'],
    ['about','About & skills','Profile picture, introduction, contact details and technical skills.'],
    ['resume','Resume & education','Internships, education, dates, descriptions and experience.'],
    ['projects','Projects','Edit or add projects, screenshots, descriptions, links and technology stacks.'],
    ['galaxy','Galaxy projects','Edit the nine project planets without changing their 3D appearance.'],
    ['contact','Contact & footer','Contact information, social links, footer and public contact labels.'],
    ['site','Navigation & SEO','Page title, descriptions, navigation labels and site icon.']
  ];
  function el(tag, cls, txt) { const n = document.createElement(tag); if(cls) n.className = cls; if(txt != null) n.textContent = txt; return n; }
  function status(msg, type='') { $('editor-status').textContent = msg; $('editor-status').className = 'status ' + type; }
  function loginStatus(msg,type='') { $('login-status').textContent = msg; $('login-status').className=type; }
  function markDirty() { dirty.add(page); updateButtons(); }
  function updateButtons() {
    const save = $('save'), discard = $('discard');
    save.disabled = busy || dirty.size === 0;
    discard.disabled = busy || dirty.size === 0;
    save.textContent = dirty.size ? 'Save & publish (' + dirty.size + ')' : 'Save & publish';
    $('logout').disabled = busy;
    pageSelect.disabled = busy;
    $('sections').querySelectorAll('button').forEach(b => b.disabled = busy);
  }
  async function request(path, method='GET', body) {
    if (!token || !path.startsWith('/') || path.startsWith('//')) throw new Error('Sign in again.');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
    const res = await fetch(API+path, {
      signal: controller.signal,
      method, redirect:'error', cache:'no-store', referrerPolicy:'no-referrer',
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28',...(body ? {'Content-Type':'application/json'}:{})},
      ...(body ? {body:JSON.stringify(body)}:{})
    });
    if (!res.ok) {
      if(res.status===401) throw new Error('GitHub token is expired or invalid. Generate a new token and sign in again.');
      if(res.status===403 || res.status===404) throw new Error('GitHub denied access. Check that your token includes this repository and Contents: Read and write.');
      if(res.status===409 || res.status===422) throw new Error('GitHub rejected the update. The branch may have changed or be protected. Reload and try again.');
      throw new Error('GitHub request failed (HTTP '+res.status+'). Try again.');
    }
    return await res.json();
    } catch (err) {
      if (err.name === 'AbortError') throw new Error('GitHub request timed out. Check your connection and retry. If publishing, first check the repository for changes.');
      throw err;
    } finally { clearTimeout(timeout); }
  }
  const bytesFromBase64 = b64 => Uint8Array.from(atob(b64.replace(/\s/g,'')), c => c.charCodeAt(0));
  function bytesToBase64(bytes) {
    let binary=''; for(let i=0;i<bytes.length;i+=32768) binary+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(binary);
  }
  async function loadPage(path) {
    if(!allowedPages.has(path)) throw new Error('Unsupported page.');
    if(docs.has(path)) return docs.get(path);
    const session = epoch;
    const file = await request(repoApi+'/contents/'+encodeURIComponent(path)+'?ref='+head);
    if (session !== epoch) throw new Error('Session changed. Sign in again.');
    if(file.encoding!=='base64') throw new Error('Unable to read this HTML page.');
    const source=new TextDecoder().decode(bytesFromBase64(file.content));
    const doc=new DOMParser().parseFromString(source,'text/html');
    if(!doc.documentElement || !doc.body) throw new Error('The HTML document cannot be parsed.');
    const entry={doc,source,sha:file.sha}; docs.set(path,entry); return entry;
  }
  async function getHead() {
    const ref = await request(repoApi+'/git/ref/heads/'+BRANCH);
    const commit = await request(repoApi+'/git/commits/'+ref.object.sha);
    head=ref.object.sha; baseTree=commit.tree.sha;
  }
  function clearSession() {
    epoch++; token=''; head=''; baseTree=''; docs.clear(); dirty.clear();
    uploads.forEach(x=>URL.revokeObjectURL(x.preview)); uploads.clear();
    busy=false; fields.replaceChildren(); editorScreen.hidden=true; $('logout').hidden=true;
    loginScreen.hidden=false; $('token').value=''; loginStatus('');
  }
  $('login-form').addEventListener('submit',async e=>{
    e.preventDefault(); if(busy) return;
    token=$('token').value.trim(); $('token').value='';
    if(!token) return;
    busy=true; $('login-btn').disabled=true; loginStatus('Checking repository access…');
    try{
      const [user,,ref] = await Promise.all([request('/user'), request(repoApi), request(repoApi+'/git/ref/heads/'+BRANCH)]);
      if(user.login.toLowerCase()!==OWNER.toLowerCase()) throw new Error('This dashboard is restricted to the portfolio owner.');
      head=ref.object.sha;
      page='index.html'; section='home'; pageSelect.value=page;
      const [commit] = await Promise.all([request(repoApi+'/git/commits/'+head),loadPage(page)]);
      baseTree=commit.tree.sha;
      $('account-name').textContent=user.login;
      loginScreen.hidden=true; editorScreen.hidden=false; $('logout').hidden=false;
      loginStatus(''); status('Signed in. Changes remain private drafts until you publish.');
      renderNav(); render();
    }catch(err){clearSession();loginStatus(err.message,'error');}
    finally{busy=false;$('login-btn').disabled=false;updateButtons();}
  });
  $('logout').addEventListener('click',()=>{
    if(!dirty.size || confirm('Log out and discard unpublished changes?')) clearSession();
  });
  window.addEventListener('beforeunload', e => { if(dirty.size){e.preventDefault();e.returnValue='';} });
  function renderNav(){
    const nav=$('sections'); nav.replaceChildren();
    const defs=page==='index.html'?sectionDefs:[['all','Page content','Edit text, images, links and metadata for this page.']];
    defs.forEach(([key,label])=>{
      const b=el('button',section===key?'active':'',label);b.type='button';
      b.addEventListener('click',()=>{section=key;search.value='';renderNav();render();});
      nav.append(b);
    });
    updateButtons();
  }
  pageSelect.addEventListener('change',async()=>{
    if(busy) return; const next=pageSelect.value; busy=true;updateButtons();
    try{await loadPage(next);page=next;section=next==='index.html'?'home':'all';search.value='';renderNav();render();status('Page loaded.');}
    catch(err){pageSelect.value=page;status(err.message,'error');}
    finally{busy=false;updateButtons();}
  });
  search.addEventListener('input',filterFields);
  function filterFields(){
    const term=search.value.trim().toLowerCase();
    fields.querySelectorAll('.field-card').forEach(card=>{
      const value=card.querySelector('input:not([type=file]),textarea')?.value || '';
      card.hidden=!!term && !(card.textContent+' '+value).toLowerCase().includes(term);
    });
    fields.querySelectorAll('.project-card').forEach(card=>{
      if(term){card.open=true;card.hidden=![...card.querySelectorAll('.field-card')].some(f=>!f.hidden)&&!card.querySelector('summary').textContent.toLowerCase().includes(term);}
      else card.hidden=false;
    });
  }
  function safeURL(raw,kind='link'){
    const value=raw.trim();
    if(!value || value==='#') return value || '#';
    if(/[<>"'\\\u0000-\u001f]/.test(value)||value.startsWith('//')) throw new Error('Use a normal HTTPS URL or a relative file path.');
    const match=value.match(/^([a-z][a-z0-9+.-]*):/i);
    if(match && !(kind==='link'?['https','http','mailto','tel']:['https','http']).includes(match[1].toLowerCase())) throw new Error('Unsupported URL type.');
    if(kind==='external' && !/^https?:\/\//i.test(value)) throw new Error('Use a complete HTTPS URL.');
    return value;
  }
  function safeDynamicText(v){
    if(/[<>"]/.test(v)) throw new Error('Project fields cannot contain <, >, or double quotes.');
    return v.trim();
  }
  function makeField(label,value,setter,{long=false,hint='',type='text',parent=fields}={}){
    const card=el('div','field-card'), id='admin-field-'+ (++fieldId);
    const lab=el('label','',label);lab.htmlFor=id;card.append(lab);
    const inp=el(long?'textarea':'input');if(!long) inp.type=type;
    inp.id=id;inp.value=value??'';if(long)inp.rows=Math.min(6,Math.max(3,Math.ceil(inp.value.length/90)));
    inp.addEventListener('input',()=>{
      try{setter(inp.value);inp.setCustomValidity('');markDirty();}
      catch(err){inp.setCustomValidity(err.message);status(err.message,'error');}
    });
    card.append(inp);
    if(hint)card.append(el('small','',hint));
    parent.append(card);return {card,inp};
  }
  function sectionHeader(title,parent=fields){parent.append(el('h2','section-subtitle',title));}
  function note(txt,parent=fields){parent.append(el('p','empty-state',txt));}
  const activeDoc=()=>docs.get(page).doc;
  function imagePreview(path){
    if(uploads.has(path)) return uploads.get(path).preview;
    try{const url=new URL(path,location.href); return /^https?:$/.test(url.protocol)?url.href:'';}catch{return '';}
  }
  function fileKind(bytes){
    if(bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71&&bytes[4]===13&&bytes[5]===10&&bytes[6]===26&&bytes[7]===10)return 'png';
    if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'jpg';
    if(String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'webp';
    if(String.fromCharCode(...bytes.slice(0,5))==='%PDF-')return 'pdf';
    if(String.fromCharCode(...bytes.slice(4,8))==='ftyp')return 'mp4';
    return '';
  }
  function mediaField(label,initial,setter,parent=fields,isPdf=false,isVideo=false){
    let current=initial||'';
    const {card,inp}=makeField(label,current,v=>{current=safeURL(v,isPdf?'link':'image');setter(current);if(preview)preview.src=imagePreview(current);},{parent,hint:isPdf?'Enter an existing PDF path, or upload a new PDF.':isVideo?'Enter an MP4 path or upload a compressed MP4 (up to 10 MB).':'Enter an existing image path or upload a new PNG, JPG or WebP (up to 5 MB).'});
    const preview=isPdf?null:el(isVideo?'video':'img');if(preview){if(isVideo){preview.controls=true;preview.muted=true;preview.playsInline=true;preview.preload='metadata';preview.setAttribute('aria-label','Current video preview');}else{preview.alt='Current image preview';preview.loading='lazy';}preview.src=imagePreview(current);card.append(preview);}
    const upload=el('input');upload.type='file';upload.accept=isPdf?'application/pdf,.pdf':isVideo?'video/mp4,.mp4':'image/png,image/jpeg,image/webp';upload.setAttribute('aria-label','Upload '+label);
    upload.addEventListener('change',async()=>{
      const file=upload.files?.[0];if(!file||busy)return;
      const capturedPage=page,capturedEpoch=epoch;
      busy=true;updateButtons();upload.disabled=true;
      try{
        if(file.size>((isPdf||isVideo)?10:5)*1024*1024)throw new Error('File is too large. Choose a smaller file.');
        let bytes=new Uint8Array(await file.arrayBuffer()),ext=fileKind(bytes);
        if(isPdf?ext!=='pdf':isVideo?ext!=='mp4':!['png','jpg','webp'].includes(ext))throw new Error('Please choose a valid '+(isPdf?'PDF':isVideo?'MP4':'PNG, JPG or WebP')+' file.');
        if(!isPdf&&!isVideo){
          const bmp=await createImageBitmap(file);
          try {
            if (file.size>300*1024 || Math.max(bmp.width,bmp.height)>1600) {
              const scale=Math.min(1,1600/Math.max(bmp.width,bmp.height));
              const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));
              canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);
              const compressed=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82));
              if(compressed?.type==='image/webp' && (compressed.size<bytes.length || scale<1)){
                bytes=new Uint8Array(await compressed.arrayBuffer());ext='webp';
              }
            }
          } finally{bmp.close();}
        }
        if(capturedEpoch!==epoch||capturedPage!==page)return;
        const stem=file.name.replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]/gi,'-').slice(0,45)||'media';
        const path='assets/uploads/'+Date.now()+'-'+crypto.randomUUID().slice(0,8)+'-'+stem+'.'+ext;
        const previewURL=URL.createObjectURL(new Blob([bytes],{type:ext==='webp'?'image/webp':file.type}));
        uploads.set(path,{bytes,preview:previewURL});
        current=path;setter(path);inp.value=path;inp.setCustomValidity('');
        if(preview)preview.src=previewURL;
        markDirty();status('File staged. Save & publish to upload it to GitHub.');
      }catch(err){status(err.message,'error');}
      finally{upload.value='';upload.disabled=false;busy=false;updateButtons();}
    });
    card.append(upload);
  }
  function changeImage(img,path){
    const doc=activeDoc(), old=img.getAttribute('src');
    img.setAttribute('src',path);
    if(old){
      doc.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(x=>{if(x.getAttribute('href')===old)x.setAttribute('href',path);});
    }
  }
  function addImage(img,parent=fields){
    const label=img.alt||'Image';
    mediaField(label,img.getAttribute('src'),v=>changeImage(img,v),parent);
    makeField(label+' — alternative text',img.alt,v=>img.alt=v,{parent});
  }
  const skipSelector='script,style,noscript,template,svg,canvas,.github-stats-widget,.portfolio-item,.typed-cursor,#portfolio-admin-link,.status-indicator,button,input,textarea,select';
  const isSkipped=n=>!n||!!n.closest(skipSelector);
  function nameFor(node){
    const p=node.parentElement;
    const cls=[...p.classList].find(x=>!/^(bi-|text-|mb-|mt-|me-|ms-|d-|col-|px-|py-)/.test(x));
    let name=cls?cls.replace(/[-_]/g,' '):({H1:'Heading',H2:'Heading',H3:'Heading',H4:'Heading',P:'Paragraph',A:'Link text',LI:'List item',STRONG:'Highlighted text',SPAN:'Text'}[p.tagName]||'Text');
    return name.charAt(0).toUpperCase()+name.slice(1);
  }
  function genericText(root,parent=fields){
    if(!root)return;
    const walker=activeDoc().createTreeWalker(root,NodeFilter.SHOW_TEXT);
    let node;
    while((node=walker.nextNode())){
      const n=node,raw=n.nodeValue,clean=raw.trim();
      if(!clean||isSkipped(n.parentElement)||n.parentElement.closest('a[href="admin.html"]'))continue;
      if(!/[\p{L}\p{N}]/u.test(clean))continue;
      const prefix=raw.match(/^\s*/)[0],suffix=raw.match(/\s*$/)[0];
      makeField(nameFor(n),clean,v=>{
        n.nodeValue=prefix+v+suffix;
        const skill=n.parentElement.closest('.skill-percent');
        if(skill){const m=v.match(/^\s*(\d{1,3})\s*%?\s*$/);if(m){const num=Math.min(100,+m[1]);skill.closest('.skill-item')?.querySelector('.progress-bar')?.setAttribute('aria-valuenow',String(num));}}
      },{long:clean.length>105,parent});
    }
  }
  function genericLinks(root,parent=fields){
    if(!root)return;const links=[...root.querySelectorAll('a[href]')].filter(a=>!isSkipped(a)&&a.getAttribute('href')!=='admin.html'&&a.getAttribute('href')!=='#');
    for(const a of links){
      const val=a.getAttribute('href'), label=(a.textContent.trim()||a.getAttribute('aria-label')||a.title||'Link').slice(0,75);
      if(/\.pdf(?:[?#]|$)/i.test(val)||a.hasAttribute('download')){
        mediaField(label+' — PDF',val,v=>{a.setAttribute('href',v);if(a.hasAttribute('download')) a.setAttribute('download',v.split('/').pop());},parent,true);
      }else{
        makeField(label+' — link',val,v=>a.setAttribute('href',safeURL(v)),{parent});
      }
    }
  }
  function generic(root,{text=true,images=true,links=true,parent=fields}={}){
    if(!root)return;
    if(images){const imgs=[...root.querySelectorAll('img')].filter(x=>!isSkipped(x));if(imgs.length){sectionHeader('Images',parent);imgs.forEach(x=>addImage(x,parent));}}
    if(text){sectionHeader('Text & information',parent);genericText(root,parent);}
    if(links){sectionHeader('Links & downloads',parent);genericLinks(root,parent);}
  }
  function updateNamedNode(root, selector, value){
    root.querySelectorAll(selector).forEach(e=>{
      const text=[...e.childNodes].find(x=>x.nodeType===Node.TEXT_NODE&&x.nodeValue.trim());
      if(text)text.nodeValue=(text.nodeValue.match(/^\s*/)[0]||'')+value;
      else e.append(activeDoc().createTextNode(' '+value));
    });
  }
  function projectField(parent,item,label,attr,fn,options={}){
    makeField(label,item.getAttribute(attr)||'',v=>{
      let val=options.url?safeURL(v,'external'):safeDynamicText(v);
      item.setAttribute(attr,val);fn?.(val);
    },{parent,long:options.long,hint:options.hint});
  }
  function setProjectStack(item,value){
    let data;try{data=JSON.parse(value);}catch{throw new Error('Tech stack must be valid JSON.');}
    if(!Array.isArray(data)||data.length>40||data.some(t=>!t||typeof t.name!=='string'||!t.name.trim()))throw new Error('Provide an array of tool objects with a name.');
    const clean=data.map(t=>({name:safeDynamicText(t.name),category:safeDynamicText(String(t.category||'')),role:safeDynamicText(String(t.role||'')),icon:/^bi-[a-z0-9-]+$/.test(t.icon)?t.icon:'bi-code-slash'}));
    item.setAttribute('data-tech-stack',JSON.stringify(clean));
    const box=item.querySelector('.project-tech-badges');
    if(box){box.replaceChildren();for(const t of clean){let b=activeDoc().createElement('button');b.type='button';b.className='tech-badge';b.setAttribute('data-tool-name',t.name);b.title=t.name+(t.role?' • '+t.role:'');let i=activeDoc().createElement('i');i.className='bi '+t.icon+' tool-icon';let n=activeDoc().createElement('span');n.className='tool-name';n.textContent=t.name;b.append(i,n);box.append(b);}}
    updateNamedNode(item,'.tech-stack-count',clean.length+' tools');
  }
  function projects(){
    const root=activeDoc().querySelector('#portfolio'),list=root?.querySelector('.isotope-container');
    if(!root||!list){note('No project list found.');return;}
    const bar=el('div','project-controls'),add=el('button','primary','+ Add project');add.type='button';bar.append(add);fields.append(bar);
    add.addEventListener('click',()=>{
      const example=list.querySelector('.portfolio-item') || docs.get(page).projectTemplate;
      if(!example){status('No project template available.','error');return;}
      const item=example.cloneNode(true),id='project-'+crypto.randomUUID().slice(0,8);
      item.id='portfolio-item-'+id;item.setAttribute('data-project-id',id);
      item.querySelectorAll('[data-project-id]').forEach(n=>n.setAttribute('data-project-id',id));
      item.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
      item.setAttribute('data-project-title','New Project');updateNamedNode(item,'.portfolio-info h4,.card-title a','New Project');
      item.setAttribute('data-project-category','Web development');updateNamedNode(item,'.project-category,.badge-category','Web development');
      item.setAttribute('data-project-year',String(new Date().getFullYear()));updateNamedNode(item,'.badge-year',String(new Date().getFullYear()));
      item.setAttribute('data-project-desc','Describe your new project.');updateNamedNode(item,'.card-desc','Describe your new project.');
      item.setAttribute('data-demo-url','#');item.setAttribute('data-github-url','https://github.com/'+OWNER);
      item.querySelectorAll('a[href]').forEach(a=>a.setAttribute('href','#'));
      const img=item.querySelector('.portfolio-image-container img');if(img){img.src='assets/img/portfolio/portfolio-3.webp';img.alt='New project screenshot';}
      setProjectStack(item,'[]');list.append(item);markDirty();render();fields.lastElementChild?.scrollIntoView({behavior:'smooth'});status('New project added to your draft. Fill in its details.');
    });
    const items=[...list.querySelectorAll('.portfolio-item[data-project-id]')];
    if(items.length&&!docs.get(page).projectTemplate)docs.get(page).projectTemplate=items[0].cloneNode(true);
    items.forEach((item,i)=>{
      const group=el('details','project-card');group.open=i===0;
      const summary=el('summary','',item.getAttribute('data-project-title')||'Project '+(i+1));group.append(summary);fields.append(group);
      projectField(group,item,'Project title','data-project-title',v=>{updateNamedNode(item,'.portfolio-info h4,.card-title a',v);summary.textContent=v;});
      projectField(group,item,'Category','data-project-category',v=>updateNamedNode(item,'.project-category,.badge-category',v));
      projectField(group,item,'Year','data-project-year',v=>updateNamedNode(item,'.badge-year',v));
      projectField(group,item,'Description','data-project-desc',v=>updateNamedNode(item,'.card-desc',v),{long:true});
      projectField(group,item,'Live demo URL','data-demo-url',v=>item.querySelectorAll('.portfolio-link,.card-title a,.btn-action-demo').forEach(a=>a.setAttribute('href',v)),{url:true});
      projectField(group,item,'GitHub repository URL','data-github-url',null,{url:true});
      const img=item.querySelector('.portfolio-image-container img');if(img)addImage(img,group);
      let stack=item.getAttribute('data-tech-stack')||'[]';try{stack=JSON.stringify(JSON.parse(stack),null,2);}catch{}
      makeField('Technology stack',stack,v=>setProjectStack(item,v),{parent:group,long:true,hint:'Edit the JSON array: each tool has name, category, role and icon (for example bi-code-slash).'});
      const controls=el('div','project-controls'),remove=el('button','danger','Delete project');remove.type='button';
      remove.addEventListener('click',()=>{if(confirm('Remove this project card?')){item.remove();markDirty();render();}});controls.append(remove);group.append(controls);
    });
    if(!items.length)note('No project cards. Add your first project.');
  }
  function gallery(){
    const doc=activeDoc(),script=doc.getElementById('portfolio-galaxy-content');
    if(!script){note('Galaxy editor data is unavailable.');return;}
    let data;try{data=JSON.parse(script.textContent);}catch{note('Galaxy editor data is invalid.');return;}
    const save=()=>{script.textContent='\n'+JSON.stringify(data,null,2).replace(/</g,'\\u003c')+'\n';};
    data.forEach((planet,i)=>{
      const group=el('details','project-card');group.open=i===0;
      const summary=el('summary','',planet.name);group.append(summary);fields.append(group);
      for(const [key,label,long] of [['name','Short name',false],['fullTitle','Full title',false],['category','Category',false],['fact','Description',true]]){
        makeField(label,planet[key],v=>{planet[key]=safeDynamicText(v);if(key==='name')summary.textContent=planet[key];save();},{parent:group,long});
      }
      for(const [key,label] of [['repoUrl','GitHub URL'],['demoUrl','Live demo URL']])makeField(label,planet[key],v=>{planet[key]=safeURL(v,'external');save();},{parent:group});
      makeField('Technologies (comma-separated)',planet.tech.join(', '),v=>{planet.tech=v.split(',').map(safeDynamicText).filter(Boolean);save();},{parent:group,long:true});
    });
  }
  function siteMetadata(doc){
    makeField('Browser tab title',doc.title,v=>doc.title=v);
    doc.querySelectorAll('meta[name="description"],meta[name="keywords"],meta[property="og:title"],meta[property="og:description"]').forEach(m=>makeField(m.getAttribute('name')||m.getAttribute('property'),m.content,v=>m.content=v,{long:true}));
    const icons=doc.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]');if(icons.length)mediaField('Site icon',icons[0].getAttribute('href'),v=>icons.forEach(x=>x.setAttribute('href',v)));
  }
  function render(){
    fields.replaceChildren();fieldId=0;
    const doc=activeDoc();
    const def=sectionDefs.find(d=>d[0]===section);
    $('section-title').textContent=def?def[1]:'Page content';
    $('section-description').textContent=def?def[2]:'Text, images, links and browser metadata. Public code is never executed inside the admin.';
    if(section==='home'){
      const hero=doc.querySelector('#hero'),background=hero?.querySelector('#hero-background-video');
      if(background){
        sectionHeader('Homepage background');
        mediaField('Background video',background.getAttribute('src'),v=>background.setAttribute('src',v),fields,false,true);
        mediaField('Video poster (loading preview)',background.getAttribute('poster'),v=>{const previous=background.getAttribute('poster');background.setAttribute('poster',v);doc.querySelectorAll('link[rel=preload][as=image]').forEach(link=>{if(link.getAttribute('href')===previous)link.setAttribute('href',v);});});
      }
      generic(hero);const typed=doc.querySelector('[data-typed-items]');
      if(typed)makeField('Rotating job titles (comma-separated)',typed.getAttribute('data-typed-items'),v=>typed.setAttribute('data-typed-items',v),{long:true});
    }else if(section==='about')generic(doc.querySelector('#about'));
    else if(section==='resume')generic(doc.querySelector('#resume'));
    else if(section==='projects')projects();
    else if(section==='galaxy')gallery();
    else if(section==='contact'){
      generic(doc.querySelector('#contact'));
      const main=doc.querySelector('main');if(main){const form=main.querySelector('.php-email-form');if(form){sectionHeader('Contact form labels');form.querySelectorAll('[placeholder]').forEach(x=>makeField(x.name+' — placeholder',x.placeholder,v=>x.placeholder=v));}}
      generic(doc.querySelector('#footer'));
      const info=doc.querySelector('.info-item')?.parentElement;if(info&&!info.closest('#contact'))generic(info);
    }else if(section==='site'){siteMetadata(doc);generic(doc.querySelector('#header')); }
    else{siteMetadata(doc);generic(doc.body);}
    if(!fields.childElementCount)note('No editable content found in this section.');
    filterFields();updateButtons();
  }
  async function discard(){
    if(busy||!dirty.size||!confirm('Discard all unpublished changes?'))return;
    busy=true;updateButtons();try{
      docs.clear();dirty.clear();uploads.forEach(x=>URL.revokeObjectURL(x.preview));uploads.clear();await getHead();await loadPage(page);render();status('Draft discarded. Latest repository version loaded.');
    }catch(err){status(err.message,'error');}finally{busy=false;updateButtons();}
  }
  $('discard').addEventListener('click',discard);
  function serialize(doc){return '<!DOCTYPE html>\n'+doc.documentElement.outerHTML+'\n';}
  $('save').addEventListener('click',async()=>{
    if(busy||!dirty.size)return;
    const invalid=fields.querySelector(':invalid');if(invalid){invalid.reportValidity();return;}
    if(!confirm('Publish these changes to GitHub main branch? They will be visible to everyone after deployment.'))return;
    busy=true;updateButtons();status('Checking the latest branch and preparing changes…');
    try{
      const ref=await request(repoApi+'/git/ref/heads/'+BRANCH);
      if(ref.object.sha!==head)throw new Error('The repository changed since sign-in. Discard and reload before publishing to avoid overwriting changes.');
      const htmlFiles=[...dirty].map(path=>({path,content:serialize(docs.get(path).doc)}));
      const staged=[...uploads].filter(([path])=>htmlFiles.some(f=>f.content.includes(path)));
      const tree=[];
      for(const f of htmlFiles){
        status('Preparing '+f.path+'…');
        const blob=await request(repoApi+'/git/blobs','POST',{content:f.content,encoding:'utf-8'});
        tree.push({path:f.path,mode:'100644',type:'blob',sha:blob.sha});
      }
      for(const [path,file] of staged){
        status('Uploading '+path.split('/').pop()+'…');
        const blob=await request(repoApi+'/git/blobs','POST',{content:bytesToBase64(file.bytes),encoding:'base64'});
        tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
      }
      const nextTree=await request(repoApi+'/git/trees','POST',{base_tree:baseTree,tree});
      const commit=await request(repoApi+'/git/commits','POST',{message:'Update portfolio content from Admin Studio',tree:nextTree.sha,parents:[head]});
      await request(repoApi+'/git/refs/heads/'+BRANCH,'PATCH',{sha:commit.sha,force:false});
      head=commit.sha;baseTree=nextTree.sha;dirty.clear();
      // Keep uploaded previews available in this session while the public site redeploys.
      status('Published successfully! GitHub commit '+commit.sha.slice(0,7)+'. Your hosting provider may need a moment to redeploy.','success');
    }catch(err){status(err.message,'error');}
    finally{busy=false;updateButtons();}
  });
})();

