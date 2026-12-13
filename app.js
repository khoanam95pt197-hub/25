const $=id=>document.getElementById(id);
const video=$("video"), canvas=$("previewCanvas"), ctx=canvas.getContext("2d");
let stream=null, facing="environment", torchOn=false, gpsText="", lastBlob=null, lastUrl=null, photoMode=false;
const weekdays=["Chủ Nhật","Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy"];
const months=["Tháng 1","Tháng 2","Tháng 3","Tháng 4","Tháng 5","Tháng 6","Tháng 7","Tháng 8","Tháng 9","Tháng 10","Tháng 11","Tháng 12"];
function stampData(d=new Date()){
 const p=n=>String(n).padStart(2,"0");
 return {time:`${p(d.getHours())}:${p(d.getMinutes())}`,date:`${p(d.getDate())} ${months[d.getMonth()]}, ${d.getFullYear()}`,day:weekdays[d.getDay()]};
}
function updateClock(){const s=stampData();$("liveTime").textContent=s.time;$("liveDate").textContent=s.date;$("liveDay").textContent=s.day}
setInterval(updateClock,1000);updateClock();
function status(t){$("status").textContent=t}
async function startCamera(){
 try{
  stopCamera();
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1920},height:{ideal:1080}},audio:false});
  video.srcObject=stream;await video.play();
  video.style.display="block";canvas.style.display="none";$("cameraHint").hidden=true;
  $("captureBtn").disabled=false;$("switchBtn").disabled=false;$("flashBtn").disabled=false;
  $("cameraLabel").textContent=facing==="environment"?"CAMERA SAU":"CAMERA TRƯỚC";
  photoMode=false;status("Camera đã sẵn sàng. Anh có thể chụp ảnh.");
 }catch(e){status("Chưa mở được camera. Hãy cấp quyền camera trong trình duyệt rồi thử lại.");$("cameraHint").hidden=false;$("retryBtn").hidden=false}
}
function stopCamera(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
$("retryBtn").addEventListener("click",startCamera);
$("switchBtn").addEventListener("click",()=>{facing=facing==="environment"?"user":"environment";startCamera()});
$("flashBtn").addEventListener("click",async()=>{
 if(!stream)return;const track=stream.getVideoTracks()[0],caps=track.getCapabilities?.();
 if(!caps?.torch){status("Thiết bị hoặc trình duyệt không hỗ trợ flash.");return}
 try{torchOn=!torchOn;await track.applyConstraints({advanced:[{torch:torchOn}]});$("flashBtn").innerHTML=(torchOn?"⚡ Bật":"⚡ Flash");}catch(e){status("Không thể bật flash trên thiết bị này.")}
});
$("gpsBtn").addEventListener("click",()=>{
 if(!navigator.geolocation){status("Trình duyệt không hỗ trợ GPS.");return}
 $("gpsBtn").innerHTML="⌖ Đang lấy GPS…";
 navigator.geolocation.getCurrentPosition(pos=>{gpsText=`GPS: ${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;$("gpsBtn").innerHTML="⌖ GPS: Bật";status("Đã lấy vị trí GPS.")},()=>{$("gpsBtn").innerHTML="⌖ GPS: Tắt";status("Không lấy được GPS. Hãy cấp quyền vị trí.")},{enableHighAccuracy:true,timeout:12000});
});
function drawStamp(context,w,h,d=new Date()){
 const s=stampData(d),show=$("showDate").checked,showGps=$("showGps").checked;
 const size=$("stampSize").value,scale=size==="large"?1.2:size==="small"?.78:1;
 const margin=Math.max(18,w*.022),timeSize=Math.max(32,w*.075)*scale;
 context.save();context.textBaseline="middle";context.shadowColor="#000";context.shadowBlur=Math.max(3,w*.004);context.shadowOffsetX=1;context.shadowOffsetY=2;
 const x=margin,y=h-margin;
 context.font=`500 ${timeSize}px Arial, sans-serif`;const tw=context.measureText(s.time).width;
 if(show){
  context.fillStyle="#fff";context.fillText(s.time,x,y-timeSize*.56);
  const lineH=timeSize*1.05,sepX=x+tw+margin*.45;
  context.shadowBlur=0;context.fillStyle="#f5bd32";context.fillRect(sepX,y-timeSize*.98,Math.max(3,w*.0035),lineH);
  context.shadowColor="#000";context.shadowBlur=Math.max(3,w*.004);
  const dateX=sepX+margin*.55,detailSize=timeSize*.31;
  context.font=`500 ${detailSize}px Arial, sans-serif`;context.fillStyle="#fff";
  context.fillText(s.date,dateX,y-timeSize*.66);
  context.fillText(s.day,dateX,y-timeSize*.17);
  let note=$("noteInput").value.trim();if(note){context.font=`500 ${detailSize*.82}px Arial`;context.fillText(note,dateX,y+detailSize*.65)}
 }
 if(showGps&&gpsText){context.font=`500 ${Math.max(12,w*.018)}px Arial`;context.fillStyle="#fff";context.fillText(gpsText,margin,h-margin*.35)}
 context.restore();
}
function renderFrame(source,w,h,d=new Date()){
 canvas.width=w;canvas.height=h;ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0,w,h);drawStamp(ctx,w,h,d);
 canvas.style.display="block";video.style.display="none";$("cameraHint").hidden=true;
}
function showResult(blob){
 lastBlob=blob;if(lastUrl)URL.revokeObjectURL(lastUrl);lastUrl=URL.createObjectURL(blob);
 $("resultImage").src=lastUrl;$("result").hidden=false;$("downloadBtn").disabled=false;
}
function canvasBlob(){return new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.96))}
$("captureBtn").addEventListener("click",async()=>{
 if(!stream)return;const d=new Date(),w=video.videoWidth,h=video.videoHeight;
 if(!w||!h){status("Camera chưa sẵn sàng.");return}
 renderFrame(video,w,h,d);const blob=await canvasBlob();showResult(blob);photoMode=true;
 status("Đã chụp ảnh. Đang mở tùy chọn lưu vào thư viện…");
 // Mobile browsers require user confirmation before writing to Photos/Gallery.
 const file=new File([blob],`TimeMark_${Date.now()}.jpg`,{type:"image/jpeg"});
 if(navigator.canShare?.({files:[file]}) && navigator.share){
   try{await navigator.share({files:[file],title:"Lưu ảnh TimeMark"});status("Hoàn tất chia sẻ. Chọn “Lưu hình ảnh” hoặc “Lưu vào thư viện” nếu được hỏi.");}
   catch(e){if(e.name!=="AbortError"){download();status("Đã tải ảnh xuống. Trình duyệt không cho phép tự ghi trực tiếp vào thư viện ảnh.");}}
 }else{
   download();status("Ảnh đã được tải xuống. Mở tệp vừa tải và chọn lưu vào thư viện ảnh.");
 }
});
$("fileInput").addEventListener("change",e=>{
 const file=e.target.files[0];if(!file)return;const img=new Image(),url=URL.createObjectURL(file),d=new Date();
 img.onload=()=>{renderFrame(img,img.naturalWidth,img.naturalHeight,d);canvasBlob().then(showResult);photoMode=true;status("Đã đóng dấu thời gian hiện tại lên ảnh đã chọn.");URL.revokeObjectURL(url)};
 img.onerror=()=>{status("Không đọc được ảnh.");URL.revokeObjectURL(url)};img.src=url;e.target.value="";
});
function download(){if(!lastBlob)return;const a=document.createElement("a"),url=URL.createObjectURL(lastBlob);a.href=url;a.download=`TimeMark_${new Date().toISOString().replace(/[:.]/g,"-")}.jpg`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("downloadBtn").addEventListener("click",download);$("saveResult").addEventListener("click",download);
$("shareResult").addEventListener("click",async()=>{
 if(!lastBlob)return;const file=new File([lastBlob],"TimeMark.jpg",{type:"image/jpeg"});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:"Ảnh TimeMark"})}catch(e){}}
 else{download();status("Thiết bị chưa hỗ trợ chia sẻ trực tiếp, ảnh đã được tải xuống.")}
});
$("settingsBtn").addEventListener("click",()=>$("settingsPanel").hidden=!$("settingsPanel").hidden);
$("closeSettings").addEventListener("click",()=>$("settingsPanel").hidden=true);
$("closeResult").addEventListener("click",()=>$("result").hidden=true);
window.addEventListener("beforeunload",stopCamera);
// Automatically request camera access as soon as the page opens.
if(navigator.mediaDevices?.getUserMedia){startCamera();}
else{status("Camera cần trình duyệt hỗ trợ và trang web HTTPS.");$("cameraHint").hidden=false;$("retryBtn").hidden=false;}
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./sw.js").catch(()=>{});
