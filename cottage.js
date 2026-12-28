(() => {
  const $ = selector => document.querySelector(selector)
  const zh = () => document.documentElement.lang.startsWith('zh')
  const room = $('#catSwatches')
  document.body.classList.add(room ? 'lounge' : 'guide')
  const menu = room ? $('.top nav') : $('[data-page=discover]').closest('nav')
  const links = [
    ['room','撸猫','Pet'],['discover','图鉴','Atlas'],['identify','匹配','Match'],
    ['collection','日记','Journal'],['care','养护','Care'],['play','问答','Quiz']
  ]
  if (!room) $('.top').insertBefore(menu, $('#language').parentElement)
  function localize() {
    const active = room ? 'room' : $('#hub').dataset.scene
    const lang = zh() ? 1 : 2
    menu.setAttribute('aria-label',zh()?'主导航':'Main navigation')
    if(room){
      links.forEach(([id,cn,en],i)=>{
        const a = menu.querySelectorAll('a')[i]
        a.textContent = zh()?cn:en
        a.dataset.zh=cn
        a.dataset.en=en
      })
    } else {
      for (const [id,cn,en] of links.slice(1)){
        const tab=menu.querySelector('[data-page="'+id+'"]')
        if(tab)tab.textContent=zh()?cn:en
      }
      const back=menu.querySelector('a[href*="room.html"]')
      back.textContent=links[0][lang]
      if(menu.firstElementChild!==back)menu.prepend(back)
      const classic=menu.querySelector('[data-page="pet"]')
      classic.hidden=true
      classic.textContent=zh()?'经典撸猫':'Classic'
      const head=$('#hub h1')
      if(head)document.title=head.textContent+' · FreeCat'
    }
    document.querySelectorAll('[data-cn]').forEach(el=>el.textContent=zh()?el.dataset.cn:el.dataset.us)
    menu.querySelectorAll('a,button').forEach(tab=>{
      const selected=tab.dataset.page?tab.dataset.page===active:tab.getAttribute('aria-current')==='page'
      if(selected)tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    })
  }
  function picture(file){
    const img = new Image()
    img.src='art/'+file+'.webp'
    img.alt=''
    img.addEventListener('error',()=>img.hidden=true)
    return img
  }
  const dialogs = new MutationObserver(records=>{
    for(const record of records) for(const el of record.addedNodes){
      if(el.nodeType!==1||!el.matches('dialog.kit-dialog')||!el.querySelector('textarea.kit-preview')||!el.querySelector('input.kit-url'))continue
      const cover=picture('share')
      cover.className='invitation'
      cover.alt=zh()?'AI 插画 · 小麦的礼盒':'AI art · Sunny’s gift'
      const caption=document.createElement('figcaption')
      caption.textContent=zh()?'AI 插画 · 邀请卡封面':'AI art · Invitation cover'
      const wrap=document.createElement('figure')
      wrap.append(cover,caption)
      el.querySelector('textarea').before(wrap)
    }
  })
  dialogs.observe(document.body,{childList:true})
  if(room){
    const host=$('#stage')
    const canvas=$('#cat')
    const frame=$('#frame')
    const hint=document.createElement('div')
    hint.className='pat-hint'
    hint.innerHTML='<img alt="" src="art/feather.webp"><span data-cn="滑动摸摸我" data-us="Stroke to pet"></span>'
    frame.append(hint)
    const response=document.createElement('div')
    response.className='reaction'
    response.setAttribute('aria-hidden','true')
    frame.append(response)
    function respond(x,y) {
      hint.hidden=true
      response.textContent='♥'
      response.style.left=x+'px'
      response.style.top=y+'px'
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        response.animate([{opacity:0,transform:'translate(-50%,0) scale(.4)'},{opacity:1,offset:.25},{opacity:0,transform:'translate(-50%,-70px) scale(1.25)'}],{duration:920})
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!canvas.hasPointerCapture(e.pointerId))return
      const rect=frame.getBoundingClientRect()
      respond(e.clientX-rect.left,e.clientY-rect.top)
    })
    canvas.addEventListener('keydown',e=>{
      if(!e.repeat&&['Enter',' '].includes(e.key)&&!canvas.hidden)respond(frame.clientWidth/2,frame.clientHeight/3)
    })
    const reload=document.createElement('button')
    reload.type='button'
    reload.dataset.cn='重新加载'
    reload.dataset.us='Retry'
    reload.className='try-again'
    reload.onclick=()=>location.reload()
    host.append(reload)
    const end=$('.room-end')
    const preview=$('.kit-share')
    if(preview)end.prepend(preview)
    const garden=document.createElement('nav')
    garden.className='garden'
    for (const [id,cn,en] of links.slice(1)){
      const a=document.createElement('a')
      a.href='index.html#'+id
      a.append(picture(id))
      const title=document.createElement('span')
      title.dataset.cn=({discover:'猫咪图鉴',identify:'外貌匹配',collection:'猫咪日记',care:'养猫手册',play:'猫咪问答'})[id]
      title.dataset.us=({discover:'Cat atlas',identify:'Trait match',collection:'My journal',care:'Cat care',play:'Cat quiz'})[id]
      a.append(title)
      garden.append(a)
    }
    garden.insertAdjacentHTML('beforeend','<small data-cn="场景图为 AI 插画" data-us="AI-illustrated scenes"></small>')
    $('.creator-bar')?.before(garden)
    const cursor=picture('feather')
    cursor.className='feather-tip'
    frame.append(cursor)
    function follow(event){
      if(event.pointerType==='touch')return
      const box=frame.getBoundingClientRect()
      cursor.style.transform='translate('+ (event.clientX-box.left-6)+'px,'+(event.clientY-box.top-47)+'px)'
    }
    canvas.addEventListener('pointermove',follow)
    canvas.addEventListener('pointerenter',follow)
    $('#options')?.addEventListener('toggle',()=>{
      if($('#options').open)$('#options .options')?.scrollIntoView({block:'nearest'})
    })
  }else{
    const hub=$('#hub')
    const hero=$('#petHero')
    const classicRoom=hero?.querySelector('a[href*="room.html"]')
    if(classicRoom)classicRoom.href='room.html'
    function syncClassic(){
      if(!hub.hidden)return
      document.title=zh()?'经典撸猫 · FreeCat':'Classic cat · FreeCat'
      $('.top nav a[href*="room.html"]')?.setAttribute('aria-current','page')
    }
    new MutationObserver(syncClassic).observe(hub,{attributes:true,attributeFilter:['hidden']})
    syncClassic()
    

    document.addEventListener('submit',e=>{
      if(e.target.id!=='matchForm')return
      const results=$('#matchResults')
      if(results){
        results.tabIndex=-1
        results.focus({preventScroll:true})
        if(innerWidth<=760)results.scrollIntoView({block:'start'})
      }
    })
    function decorate(){
      for(const el of hub.querySelectorAll('.hub-empty:not([data-painted])')){
        el.dataset.painted='true'
        const img=picture('empty')
        img.alt=zh()?'AI 插画 · 毯子里的小麦':'AI art · Sunny in a blanket'
        el.prepend(img)
      }
      for (const e of hub.querySelectorAll('img[data-atlas-image]')){
        if(e.complete && e.naturalWidth && e.parentElement.dataset.photoState==='loading'){
          e.parentElement.dataset.photoState='ready'
          e.previousElementSibling.hidden=true
        }
      }
    }
    new MutationObserver(decorate).observe(hub,{childList:true,subtree:true})
    document.addEventListener('cat-navigation',localize)
    const navChange=new MutationObserver(records=>{
      if(records.some(record=>Array.from(record.addedNodes).some(el=>el.dataset?.page==='pet'))) localize()
    })
    navChange.observe(menu,{childList:true})
    $('.brand').href='room.html'
    decorate()
    document.addEventListener('error',e=>{
      if(e.target.matches?.('.chapter img,.hub-empty img,.brand-icon'))e.target.hidden=true
      if(e.target.matches?.('img[data-atlas-image]')){
        e.target.parentElement.classList.add('missing')
      }
    },true)

  }
  if(!room){
    const refresh=()=>{
      const header=$('#hub h1')
      if(header&&!$('#hub').hidden)document.title=header.textContent+' · FreeCat'
      else document.title=zh()?'经典撸猫 · FreeCat':'Classic · FreeCat'
    }
    new MutationObserver(refresh).observe($('#hub'),{childList:true})
  }
  localize()
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
})()
