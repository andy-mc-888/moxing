async function init(){
 await Promise.all(Object.entries(assets).map(async([name,base])=>{let img=new Image;img.src='data:image/webp;base64,'+base;imgs[name]=img;await img.decode()}))
 await Promise.all([document.fonts.load('40px brush'),document.fonts.load('240px wild')]);
 document.body.style.setProperty('--paper','url('+imgs.cover.src+')');
 document.body.style.setProperty('--red','url('+paintStrip(600,135,'#a62916').toDataURL()+')');
 portRed=paintStrip(600,135,'#a62d1b');black=paintStrip(600,135,'#161816');logo();home();requestAnimationFrame(frame)
}
init()
