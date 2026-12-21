(() => {
  const pairs = [
    {changed: 1937738, left: 'media/window-321.jpg', right: 'media/room-321.jpg'},
    {changed: 481334, left: 'media/window-354.jpg', right: 'media/room-354.jpg'},
    {changed: 226971, left: 'media/window-360.jpg', right: 'media/room-360.jpg'},
    {changed: 2, left: 'media/window-366.jpg', right: 'media/room-366.jpg'},
    {changed: 0, left: 'media/window-384.jpg', right: 'media/window-384.jpg'}
  ];
  const box=document.querySelector('#compare'), slider=box.querySelector('input');
  const buttons=box.querySelectorAll('button');
  function show(i){
    const pair=pairs[i];
    box.querySelector('#room').src=pair.right;
    box.querySelector('#outside').src=pair.left;
    box.querySelector('output').textContent='差のある画素　'+pair.changed.toLocaleString('ja-JP');
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  }
  buttons.forEach((b,i)=>b.onclick=()=>show(i));
  function slide(){box.style.setProperty('--split',slider.value+'%')}
  slider.oninput=slide;
  show(0);slide();
})();
