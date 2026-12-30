export const dynamic = 'force-dynamic';
// Throwaway test board: ?z=0.6&s=0.8&d=390x844&u=/a&u=/b
export default function Page() {
  return (
    <div id="board" style={{ position: 'fixed', inset: 0, zIndex: 999, background: '#fff', display: 'flex', flexWrap: 'wrap', gap: 6, alignContent: 'start' }}>
      <script dangerouslySetInnerHTML={{ __html: `(function(){var q=new URLSearchParams(location.search),z=+(q.get('z')||.6),s=+(q.get('s')||0),B=document.getElementById('board');try{localStorage.setItem('valorix-welcome-v1','1')}catch(e){}
setTimeout(function(){q.getAll('u').forEach(function(u){q.getAll('d').forEach(function(d){var w=+d.split('x')[0],h=+d.split('x')[1],o=document.createElement('div'),f=document.createElement('iframe');o.style.cssText='overflow:hidden;width:'+w*z+'px;height:'+h*z+'px';f.style.cssText='border:0;transform-origin:0 0;width:'+w+'px;height:'+h+'px;transform:scale('+z+')';f.src=u;o.appendChild(f);B.appendChild(o);if(s)setTimeout(function(){var W=f.contentWindow,t=s*h,y=0;W.document.documentElement.style.scrollBehavior='auto';var k=setInterval(function(){y+=t/90;W.scrollTo(0,y);if(y>=t)clearInterval(k)},40)},5000)})})},2500)})()` }} />
    </div>
  );
}
