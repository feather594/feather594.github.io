/* global Fluid */

/**
 * Modified from https://blog.skk.moe/post/hello-darkmode-my-old-friend/
 */
(function(window, document) {
  var rootElement = document.documentElement;
  var colorSchemaStorageKey = 'Fluid_Color_Scheme';
  var colorSchemaMediaQueryKey = '--color-mode';
  var userColorSchemaAttributeName = 'data-user-color-scheme';
  var defaultColorSchemaAttributeName = 'data-default-color-scheme';
  var colorToggleButtonSelector = '#color-toggle-btn';
  var colorToggleIconSelector = '#color-toggle-icon';
  var iframeSelector = 'iframe';

  function setLS(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (e) {}
  }

  function removeLS(k) {
    try {
      localStorage.removeItem(k);
    } catch (e) {}
  }

  function getLS(k) {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  }

  function getSchemaFromHTML() {
    var res = rootElement.getAttribute(defaultColorSchemaAttributeName);
    if (typeof res === 'string') {
      return res.replace(/["'\s]/g, '');
    }
    return null;
  }

  function getSchemaFromCSSMediaQuery() {
    var res = getComputedStyle(rootElement).getPropertyValue(
      colorSchemaMediaQueryKey
    );
    if (typeof res === 'string') {
      return res.replace(/["'\s]/g, '');
    }
    return null;
  }

  function resetSchemaAttributeAndLS() {
    rootElement.setAttribute(userColorSchemaAttributeName, getDefaultColorSchema());
    removeLS(colorSchemaStorageKey);
  }

  var validColorSchemaKeys = {
    dark : true,
    light: true
  };

  function getDefaultColorSchema() {
    // 取默认字段的值
    var schema = getSchemaFromHTML();
    // 如果明确指定了 schema 则返回
    if (validColorSchemaKeys[schema]) {
      return schema;
    }
    // 默认优先按 prefers-color-scheme
    schema = getSchemaFromCSSMediaQuery();
    if (validColorSchemaKeys[schema]) {
      return schema;
    }
    // 否则按本地时间是否大于 18 点或凌晨 0 ~ 6 点
    var hours = new Date().getHours();
    if (hours >= 18 || (hours >= 0 && hours <= 6)) {
      return 'dark';
    }
    return 'light';
  }

  function applyCustomColorSchemaSettings(schema) {
    // 接受从「开关」处传来的模式，或者从 localStorage 读取，否则按默认设置值
    var current = schema || getLS(colorSchemaStorageKey) || getDefaultColorSchema();

    if (current === getDefaultColorSchema()) {
      // 当用户切换的显示模式和默认模式相同时，则恢复为自动模式
      resetSchemaAttributeAndLS();
    } else if (validColorSchemaKeys[current]) {
      rootElement.setAttribute(
        userColorSchemaAttributeName,
        current
      );
    } else {
      // 特殊情况重置
      resetSchemaAttributeAndLS();
      return;
    }

    // 根据当前模式设置图标
    setButtonIcon(current);

    // 设置代码高亮
    setHighlightCSS(current);

    // 设置其他应用
    setApplications(current);
  }

  var invertColorSchemaObj = {
    dark : 'light',
    light: 'dark'
  };

  function getIconClass(scheme) {
    return 'icon-' + scheme;
  }

  function toggleCustomColorSchema() {
    var currentSetting = getLS(colorSchemaStorageKey);

    if (validColorSchemaKeys[currentSetting]) {
      // 从 localStorage 中读取模式，并取相反的模式
      currentSetting = invertColorSchemaObj[currentSetting];
    } else if (currentSetting === null) {
      // 当 localStorage 中没有相关值，或者 localStorage 抛了 Error
      // 先按照按钮的状态进行切换
      var iconElement = document.querySelector(colorToggleIconSelector);
      if (iconElement) {
        currentSetting = iconElement.getAttribute('data');
      }
      if (!iconElement || !validColorSchemaKeys[currentSetting]) {
        // 当 localStorage 中没有相关值，或者 localStorage 抛了 Error，则读取默认值并切换到相反的模式
        currentSetting = invertColorSchemaObj[getSchemaFromCSSMediaQuery()];
      }
    } else {
      return;
    }
    // 将相反的模式写入 localStorage
    setLS(colorSchemaStorageKey, currentSetting);

    return currentSetting;
  }

  function setButtonIcon(schema) {
    if (validColorSchemaKeys[schema]) {
      // 切换图标
      var icon = getIconClass('dark');
      if (schema) {
        icon = getIconClass(schema);
      }
      var iconElement = document.querySelector(colorToggleIconSelector);
      if (iconElement) {
        iconElement.setAttribute(
          'class',
          'iconfont ' + icon
        );
        iconElement.setAttribute(
          'data',
          invertColorSchemaObj[schema]
        );
      } else {
        // 如果图标不存在则说明图标还没加载出来，等到页面全部加载再尝试切换
        Fluid.utils.waitElementLoaded(colorToggleIconSelector, function() {
          var iconElement = document.querySelector(colorToggleIconSelector);
          if (iconElement) {
            iconElement.setAttribute(
              'class',
              'iconfont ' + icon
            );
            iconElement.setAttribute(
              'data',
              invertColorSchemaObj[schema]
            );
          }
        });
      }
      if (document.documentElement.getAttribute('data-user-color-scheme')) {
        var color = getComputedStyle(document.documentElement).getPropertyValue('--navbar-bg-color').trim()
        document.querySelector('meta[name="theme-color"]').setAttribute('content', color)
      }
    }
  }

  function setHighlightCSS(schema) {
    // 启用对应的代码高亮的样式
    var lightCss = document.getElementById('highlight-css');
    var darkCss = document.getElementById('highlight-css-dark');
    if (schema === 'dark') {
      if (darkCss) {
        darkCss.removeAttribute('disabled');
      }
      if (lightCss) {
        lightCss.setAttribute('disabled', '');
      }
    } else {
      if (lightCss) {
        lightCss.removeAttribute('disabled');
      }
      if (darkCss) {
        darkCss.setAttribute('disabled', '');
      }
    }

    setTimeout(function() {
      // 设置代码块组件样式
      document.querySelectorAll('.markdown-body pre').forEach((pre) => {
        var cls = Fluid.utils.getBackgroundLightness(pre) >= 0 ? 'code-widget-light' : 'code-widget-dark';
        var widget = pre.querySelector('.code-widget-light, .code-widget-dark');
        if (widget) {
          widget.classList.remove('code-widget-light', 'code-widget-dark');
          widget.classList.add(cls);
        }
      });
    }, 200);
  }

  function setApplications(schema) {
    // 设置 remark42 评论主题
    if (window.REMARK42) {
      window.REMARK42.changeTheme(schema);
    }

    // 设置 utterances 评论主题
    var utterances = document.querySelector('.utterances-frame');
    if (utterances) {
      var utterancesTheme = schema === 'dark' ? window.UtterancesThemeDark : window.UtterancesThemeLight;
      const message = {
        type : 'set-theme',
        theme: utterancesTheme
      };
      utterances.contentWindow.postMessage(message, 'https://utteranc.es');
    }

    // 设置 giscus 评论主题
    var giscus = document.querySelector('iframe.giscus-frame');
    if (giscus) {
      var giscusTheme = schema === 'dark' ? window.GiscusThemeDark : window.GiscusThemeLight;
      const message = {
        setConfig: {
          theme: giscusTheme,
        }
      };
      // giscus.style.cssText += 'color-scheme: normal;';
      giscus.contentWindow.postMessage({ 'giscus': message }, 'https://giscus.app');
    }
  }

  // 当页面加载时，将显示模式设置为 localStorage 中自定义的值（如果有的话）
  applyCustomColorSchemaSettings();

  Fluid.utils.waitElementLoaded(colorToggleIconSelector, function() {
    applyCustomColorSchemaSettings();
    var button = document.querySelector(colorToggleButtonSelector);
    if (button) {
      // 当用户点击切换按钮时，获得新的显示模式、写入 localStorage、并在页面上生效
      button.addEventListener('click', function() {
        applyCustomColorSchemaSettings(toggleCustomColorSchema());
      });
      var icon = document.querySelector(colorToggleIconSelector);
      if (icon) {
        // 光标悬停在按钮上时，切换图标
        button.addEventListener('mouseenter', function() {
          var current = icon.getAttribute('data');
          icon.classList.replace(getIconClass(invertColorSchemaObj[current]), getIconClass(current));
        });
        button.addEventListener('mouseleave', function() {
          var current = icon.getAttribute('data');
          icon.classList.replace(getIconClass(current), getIconClass(invertColorSchemaObj[current]));
        });
      }
    }
  });

  Fluid.utils.waitElementLoaded(iframeSelector, function() {
    applyCustomColorSchemaSettings();
  });
  
})(window, document);
/* Mirage bloom: early v1 */
;(function startMirageBloom(base, painter, workerEntry) {
  if (!window.MutationObserver || !window.requestAnimationFrame) return;
  const root=document.documentElement;
  function mount() {
    const banner=document.getElementById('banner');
    if(!banner || !document.body) return;
    const home=document.body.classList.contains('is-home');
    const host=home ? banner.querySelector('.mirage-orbit') : banner;
    if(!host) return;
    parser.disconnect();
    if(banner.querySelector('.mirage-bloom')) return;

    const field=document.createElement('div');
    field.className='mirage-bloom';
    field.setAttribute('aria-hidden','true');
    const nodes=[document.createElement('canvas'),document.createElement('canvas')];
    const contexts=nodes.map(c=>c.getContext('2d'));
    if(!contexts[0] || !contexts[1]) return;
    nodes.forEach(c=>field.appendChild(c));
    host.insertBefore(field,host.firstChild);
    // If an old stylesheet is cached, do not put unstyled canvases in the layout.
    if(window.getComputedStyle && window.getComputedStyle(field).position!=='absolute') {
      field.remove();
      return;
    }

    // Leave these exact nodes and their CSS animation timelines in place
    // through the preview, high resolution handoff and color changes.
    let active=null, finished='', inView=true, resizeTimer=0;
    let queued=0, stopped=false;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const surface=n=>{
      const c=document.createElement('canvas');
      c.width=c.height=n;
      return c;
    };
    function release(frames) {
      if(frames) frames.forEach(f=>{if(f.close) f.close();});
    }
    function stopWorker(job) {
      clearTimeout(job.timeout);
      if(job.worker) job.worker.terminate();
      if(job.url) URL.revokeObjectURL(job.url);
      job.worker=null;
      job.url=null;
    }
    function cancel() {
      const job=active;
      active=null;
      if(!job) return;
      stopWorker(job);
      cancelAnimationFrame(job.frame);
      if(job.image) job.image.onload=job.image.onerror=null;
      release(job.final);
    }
    function present(job, frames, mix) {
      const n=job.spec.pixels;
      contexts.forEach((ctx,i)=>{
        const c=nodes[i];
        if(c.width!==n || c.height!==n) c.width=c.height=n;
        ctx.globalCompositeOperation='copy';
        if(mix<1) {
          // Interpolate premultiplied color and alpha without an empty frame.
          ctx.globalAlpha=1-mix;
          ctx.drawImage(job.preview[i],0,0);
          ctx.globalCompositeOperation='lighter';
        }
        ctx.globalAlpha=mix;
        ctx.drawImage(frames[i],0,0);
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='source-over';
      });
    }
    function complete(job,frames) {
      if(active!==job){release(frames);return;}
      stopWorker(job);
      job.final=frames;
      if(job.image) job.image.onload=job.image.onerror=null;
      let start;
      function draw(now) {
        if(active!==job) return;
        if(start===undefined) start=now;
        const mix=!job.preview || reduced.matches ? 1 : Math.min(1,(now-start)/135);
        present(job,frames,mix);
        if(mix<1) job.frame=requestAnimationFrame(draw);
        else {
          finished=job.key;
          release(frames);
          active=null;
        }
      }
      job.frame=requestAnimationFrame(draw);
    }
    function fallback(job) {
      if(active!==job || job.fallback || job.final) return;
      stopWorker(job);
      job.fallback=true;
      const p=painter(job.spec,surface);
      function slice() {
        if(active!==job) return;
        const until=performance.now()+3.5;
        do {
          if(p.step()){complete(job,p.images);return;}
        } while(performance.now()<until);
        job.frame=requestAnimationFrame(slice);
      }
      job.frame=requestAnimationFrame(slice);
    }
    function fullQuality(job) {
      if(!window.Worker || !window.OffscreenCanvas ||
          !OffscreenCanvas.prototype.transferToImageBitmap) return fallback(job);
      try {
        const source='const makePainter='+painter.toString()+';self.onmessage='+workerEntry.toString()+';';
        job.url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
        const worker=new Worker(job.url);
        job.worker=worker;
        worker.onmessage=e=>{
          if(active!==job || job.worker!==worker){release(e.data);return;}
          if(e.data && e.data.length===2) complete(job,e.data);
          else fallback(job);
        };
        worker.onerror=e=>{e.preventDefault();fallback(job);};
        worker.onmessageerror=()=>fallback(job);
        job.timeout=setTimeout(()=>fallback(job),4500);
        worker.postMessage(job.spec);
      } catch (_) {fallback(job);}
    }
    function firstFrame(job) {
      const img=new Image();
      job.image=img;
      img.decoding='async';
      img.fetchPriority='high';
      img.onload=()=>{
        if(active!==job || job.final) return;
        const w=img.naturalWidth/2,h=img.naturalHeight,n=job.spec.pixels;
        if(!w || !h) return;
        // A single cached SVG contains two independently rotating layers.
        const previews=nodes.map((_,i)=>{
          const c=surface(n);
          c.getContext('2d').drawImage(img,i*w,0,w,h,0,0,n,n);
          return c;
        });
        job.preview=previews;
        present(job,previews,1);
      };
      img.onerror=()=>{job.image=null;};
      img.src=base+(home?'rose':'flower')+(job.spec.light?'-light.svg':'-dark.svg');
    }
    function render() {
      queued=0;
      if(stopped || !inView || document.hidden) return;
      const width=field.clientWidth,height=field.clientHeight;
      if(!width || !height) return;
      const light=(root.getAttribute('data-user-color-scheme') ||
                   root.getAttribute('data-default-color-scheme'))==='light';
      const size=home?Math.min(width,height):Math.min(width*(width<680 ? .85 : .635),height*1.49,1024);
      const ratio=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt(1100000)/size);
      const pixels=Math.ceil(size*ratio);
      const key=[size,ratio,light].join('/');
      nodes.forEach((node,index)=>{
        const x=home ? width/2 : width*(index ? .946 : .047);
        const y=home ? height/2 : height*(index ? .43 : .69);
        node.style.left=(x-size/2)+'px';
        node.style.top=(y-size/2)+'px';
        node.style.width=node.style.height=size+'px';
      });
      if((active && active.key===key) || (!active && finished===key)) return;
      cancel();
      finished='';
      const job={key,spec:{home,size,ratio,pixels,light}};
      active=job;
      firstFrame(job);
      // Race the preview against the worker; never delay a finished image.
      fullQuality(job);
    }
    function schedule() {
      if(!queued) queued=requestAnimationFrame(render);
    }
    function visibility() {
      stopped=!inView || document.hidden;
      field.classList.toggle('is-paused',stopped);
      if(stopped) cancel();
      else schedule();
    }
    function resize() {
      clearTimeout(resizeTimer);
      resizeTimer=setTimeout(schedule,125);
    }
    new MutationObserver(schedule).observe(root,{
      attributes:true,attributeFilter:['data-user-color-scheme','data-default-color-scheme']
    });
    if(window.ResizeObserver) new ResizeObserver(resize).observe(field);
    if(window.IntersectionObserver) new IntersectionObserver(entries=>{
      inView=entries[entries.length-1].isIntersecting;
      visibility();
    }).observe(banner);
    window.addEventListener('resize',resize,{passive:true});
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('pagehide',()=>{stopped=true;cancel();});
    window.addEventListener('pageshow',visibility);
    visibility();
  }
  const parser=new MutationObserver(mount);
  parser.observe(root,{childList:true,subtree:true});
  mount();
  document.addEventListener('DOMContentLoaded',()=>parser.disconnect(),{once:true});
})("/img/mirage-bloom-v1/",
function makePainter(spec, surface) {
  const {home, light, size, ratio, pixels} = spec;
  const tau = Math.PI * 2;
  const ink = home
    ? (light ? ['#006f96','#663abb'] : ['#80dddf','#aa9bff'])
    : (light ? ['#087fa5','#664aba'] : ['#75e8ff','#b39aff']);
  const accent = home ? (light ? '#b36224' : '#ffbe87') : (light ? '#b16625' : '#ffce93');
  const count = home ? 36 : 54;
  const images = [surface(pixels), surface(pixels)];
  let index = 0, line = 0, ctx;

  function tint(c, alpha) {
    return c + ('0' + Math.round(alpha*255).toString(16)).slice(-2);
  }
  function dot(x,y,r,fill) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,tau);
    ctx.fillStyle=fill;
    ctx.fill();
  }
  function glow(x,y,r,c,alpha) {
    const fill = ctx.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,tint(c,alpha));
    fill.addColorStop(.28,tint(c,alpha*.46));
    fill.addColorStop(1,tint(c,0));
    dot(x,y,r,fill);
  }
  function stroke(color) {
    const n = home ? 5 : (index ? 9 : 7);
    const base = home ? .31 : .305-.15*(line/53);
    const amplitude = home ? .15 : .171-.096*(line/53);
    const phase = home ? line*.095 : 0;
    const angle = home ? -line*.014 : .54*(line/53)+.31*index;
    const step = home ? .006 : .0038;
    const end = home ? 6.29 : tau;
    const scale = home && index ? .73 : 1;
    const strong = line%9===0;
    const {sin,cos}=Math;
    ctx.beginPath();
    for(let t=0;t<end;t+=step) {
      const r=size*(base+amplitude*cos(n*t+phase))*scale;
      ctx.lineTo(r*cos(t+angle), r*sin(t+angle));
    }
    ctx.closePath();
    if(home) {
      ctx.lineWidth=.85;
      ctx.strokeStyle=color+(light ? (strong?'c0':'5c') : (strong?'ac':'45'));
    } else {
      ctx.lineWidth=strong ? .95 : .72;
      ctx.strokeStyle=!line ? tint(accent,.74) : tint(color,strong ? .57 : .225);
    }
    ctx.stroke();
  }
  function step() {
    const color=ink[index];
    if(!line) {
      ctx=images[index].getContext('2d');
      ctx.scale(ratio,ratio);
      ctx.translate(size/2,size/2);
      if(!home) glow(0,0,size*.49,color,light ? .075 : .115);
    }
    stroke(color);
    if(++line < count) return false;
    const tips=home ? 10 : (index ? 9 : 7);
    for(let k=0;k<tips;k++) {
      const a=k*tau/tips+(home ? 0 : .31*index);
      const radius=size*(home ? .47 : .476);
      const x=radius*Math.cos(a), y=radius*Math.sin(a);
      if(home) dot(x,y,k%2 ? 1 : 2,index ? color : accent);
      else {
        dot(x,y,1.9,accent);
        glow(x,y,12,accent,.45);
        dot(.39*size*Math.cos(a+.12),.39*size*Math.sin(a+.12),1.45,color);
      }
    }
    line=0;
    return ++index===2;
  }
  return {images,step};
},
function renderInWorker(event) {
  try {
    const paint=makePainter(event.data, n=>new OffscreenCanvas(n,n));
    while(!paint.step()) { /* finish the pair off the main thread */ }
    const frames=paint.images.map(c=>c.transferToImageBitmap());
    self.postMessage(frames,frames);
  } catch (_) {
    self.postMessage(null);
  }
});
