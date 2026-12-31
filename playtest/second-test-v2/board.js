// UI改善案（2026-11-19）：3Dに人物のコマを置く「自分の配置」はなくした。
// 残しているのは、3Dの高さを第二テストの画面へ伝える処理だけ（スマホで1本のスクロールにするため）。
// 元のファイルは board-配置機能つき_旧.js.txt に残してある。
(function(){
 'use strict';
 if(window.parent===window)return;
 let reportedHeight=0;
 const reportHeight=()=>{const height=Math.ceil(document.querySelector('main').getBoundingClientRect().height);if(height!==reportedHeight){reportedHeight=height;window.parent.postMessage({type:'second-test-scene-height',height},location.origin);}};
 new ResizeObserver(reportHeight).observe(document.querySelector('main'));
 window.addEventListener('load',reportHeight);
})();
