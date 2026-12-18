/* The dropdown from Ritz Interface Studies (select.js + menu.js), trimmed to a plain
   listbox. The native select keeps the value; this only draws the trigger and the menu,
   which grows from the trigger's corner and keeps a check on the chosen row. */
(()=>{
const html=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
const CHECK='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>'
const DOWN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>'

// Start on mouse press. Touch must still be able to turn into a scroll,
// and keyboard and assistive-technology clicks have no pointerdown.
function bindTrigger(button,toggle){
 let pressed=false
 button.onpointerdown=e=>{
  pressed=e.isPrimary&&e.pointerType==='mouse'&&e.button===0&&!e.ctrlKey
  if(!pressed)return
  e.preventDefault()
  button.focus({preventScroll:true})
  toggle()
 }
 button.onpointercancel=()=>{pressed=false}
 button.onclick=e=>{
  const handled=pressed&&e.detail>0
  pressed=false
  if(handled)return
  button.focus({preventScroll:true})
  toggle()
 }
}
function retire(menu){
 if(menu.inert&&menu.matches(':popover-open'))menu.hidePopover()
}
function dismissMenu(menu){
 menu.inert=true
 // Keep the same top-layer node through an interrupted fade, so reopening
 // reverses its opacity instead of restarting the entrance.
 const fade=menu.getAnimations().find(a=>a.transitionProperty==='opacity')
 if(!fade){retire(menu);return}
 fade.finished.then(()=>retire(menu),()=>retire(menu))
}

let sequence=0
class RitzSelect extends HTMLElement{
 connectedCallback(){
  if(this.trigger)return
  const select=this.select=this.querySelector('select')
  const name=select.getAttribute('aria-label')||''
  const id='picker-'+(++sequence)
  this.insertAdjacentHTML('beforeend',
   '<button type="button" class="pickTrigger" role="combobox" aria-label="'+html(name)+'" id="'+id+'" aria-controls="'+id+'-list" aria-expanded="false" aria-haspopup="listbox"></button>'+
   '<span role="listbox" class="pickMenu menuSurface" id="'+id+'-list" aria-label="'+html(name)+'"></span>')
  const trigger=this.trigger=this.querySelector('button'),menu=this.menu=this.querySelector('.pickMenu')
  menu.inert=true
  menu.popover='manual'
  const scroll=this.scrollArea=document.createElement('span')
  scroll.className='pickScroll'
  menu.append(scroll)
  select.hidden=true
  this.options=Array.from(select.options)
  this.options.forEach((opt,i)=>{
   scroll.insertAdjacentHTML('beforeend','<span class="pickOption" role="option" id="'+id+'-'+i+'"><span class="pickText">'+html(opt.text)+'</span>'+CHECK+'</span>')
  })
  this.rows=Array.from(scroll.children)
  this.sync()
  select.addEventListener('change',()=>this.sync())
  bindTrigger(trigger,()=>this.opened?this.close():this.open())
  trigger.onkeydown=e=>{
   if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey&&!['ArrowDown','ArrowUp'].includes(e.key))return
   if(e.key==='Tab'){
    if(this.opened)this.keyboard?this.commit(this.index):this.close()
    return
   }
   if(this.handle(e.key)){
    e.preventDefault()
    e.stopPropagation()
   }
  }
  menu.onmousedown=e=>e.preventDefault()
  menu.onpointermove=e=>{
   if(e.pointerType==='touch')return
   const i=this.rows.indexOf(e.target.closest('[role=option]'))
   if(i>=0&&i!==this.index)this.highlight(i,false)
  }
  menu.onclick=e=>{
   e.preventDefault()
   const i=this.rows.indexOf(e.target.closest('[role=option]'))
   if(i>=0)this.commit(i)
  }
 }
 disconnectedCallback(){this.close()}
 // Call after setting the select's value from code.
 sync(){
  const i=this.select.selectedIndex
  this.trigger.innerHTML='<span class="pickText">'+html(this.options[i]?.text||'')+'</span>'+DOWN
  this.rows.forEach((row,k)=>row.setAttribute('aria-selected',String(i===k)))
 }
 open(){
  if(this.opened)return
  this.opened=true
  this.query=''
  this.trigger.setAttribute('aria-expanded','true')
  if(!this.menu.matches(':popover-open')){
   this.menu.style.left='0px'
   this.menu.showPopover()
  }
  this.position()
  this.highlight(this.select.selectedIndex,false)
  this.menu.inert=false
  const events=this.events=new AbortController()
  const outside=e=>{if(!this.contains(e.target))this.close()}
  const opts={capture:true,signal:events.signal}
  document.addEventListener('pointerdown',outside,opts)
  document.addEventListener('focusin',outside,opts)
  this.visibility=new IntersectionObserver(([entry])=>{
   if(!events.signal.aborted&&!entry.isIntersecting)this.close()
  })
  this.visibility.observe(this.trigger)
  const update=e=>{
   if(e.target===this.scrollArea||events.signal.aborted)return
   if(!this.frame)this.frame=requestAnimationFrame(()=>{
    this.frame=0
    if(!this.trigger.getClientRects().length)this.close()
    else this.position()
   })
  }
  window.addEventListener('scroll',update,opts)
  window.addEventListener('resize',update,opts)
  window.visualViewport?.addEventListener('resize',update,opts)
  window.visualViewport?.addEventListener('scroll',update,opts)
  this.observer=new ResizeObserver(update)
  this.observer.observe(this.trigger)
 }
 position(){
  const rect=this.getBoundingClientRect(),menu=this.menu,v=window.visualViewport
  const origin=menu.getBoundingClientRect().left-(parseFloat(menu.style.left)||0)
  const top=v?.offsetTop||0,left=(v?.offsetLeft||0)+origin
  const width=Math.min(v?.width||innerWidth,document.documentElement.getBoundingClientRect().width),height=v?.height||innerHeight
  const above=rect.top-top-16,below=top+height-rect.bottom-16
  const w=Math.min(width-20,Math.max(186,rect.width))
  menu.style.width=w+'px'
  const full=this.scrollArea.scrollHeight+2
  const up=below<full&&above>below
  const h=Math.max(0,Math.min(full,up?above:below))
  const right=rect.left+w>left+width-10
  menu.style.setProperty('--originY',up?'100%':'0%')
  menu.style.setProperty('--originX',right?'100%':'0%')
  menu.style.maxHeight=h+'px'
  menu.style.left=(clamp(right?rect.right-w:rect.left,left+10,left+width-w-10)-origin)+'px'
  menu.style.top=Math.round(up?rect.top-h-6:rect.bottom+6)+'px'
  if(this.keyboard)this.reveal()
 }
 reveal(){
  const row=this.rows[this.index],menu=this.scrollArea
  if(row.offsetTop<menu.scrollTop+5)menu.scrollTop=row.offsetTop-5
  else if(row.offsetTop+row.offsetHeight>menu.scrollTop+menu.clientHeight-5)
   menu.scrollTop=row.offsetTop+row.offsetHeight-menu.clientHeight+5
 }
 highlight(i,keyboard){
  this.keyboard=keyboard
  this.index=i
  this.rows.forEach((row,k)=>row.toggleAttribute('data-active',i===k))
  this.trigger.setAttribute('aria-activedescendant',this.rows[i].id)
  this.reveal()
 }
 close(){
  if(!this.opened)return
  this.opened=false
  this.events.abort()
  this.observer?.disconnect()
  this.visibility?.disconnect()
  cancelAnimationFrame(this.frame)
  this.frame=0
  this.trigger.setAttribute('aria-expanded','false')
  this.trigger.removeAttribute('aria-activedescendant')
  dismissMenu(this.menu)
 }
 commit(i){
  const changed=i!==this.select.selectedIndex
  this.select.selectedIndex=i
  this.close()
  this.trigger.focus({preventScroll:true})
  if(changed){
   this.select.dispatchEvent(new Event('input',{bubbles:true}))
   this.select.dispatchEvent(new Event('change',{bubbles:true}))
  }
 }
 handle(key){
  const last=this.rows.length-1
  if(key==='Escape'){
   if(!this.opened)return false
   this.close()
  }else if(key==='Enter'||key===' '){
   if(this.opened)this.commit(this.index)
   else this.open()
  }else if(key==='ArrowDown'||key==='ArrowUp'){
   if(!this.opened)this.open()
   else this.highlight(clamp(this.index+(key==='ArrowDown'?1:-1),0,last),true)
  }else if(['Home','End','PageDown','PageUp'].includes(key)){
   this.open()
   this.highlight(key==='Home'||key==='PageUp'?0:last,true)
  }else if(key.length===1){
   this.open()
   const now=performance.now(),letter=key.toLowerCase()
   if(now-this.time>650||this.query===letter)this.query=''
   this.time=now
   this.query+=letter
   const start=this.index+(this.query.length===1?1:0)
   for(let k=0;k<=last;k++){
    const i=(start+k)%this.rows.length
    if(this.rows[i].textContent.toLowerCase().startsWith(this.query)){
     this.highlight(i,true)
     break
    }
   }
  }else return false
  return true
 }
}
// Older engines keep the native select.
if('showPopover' in HTMLElement.prototype)customElements.define('ritz-select',RitzSelect)
})()
