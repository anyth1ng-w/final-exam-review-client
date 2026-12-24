package local.study.examdesk;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import java.nio.charset.StandardCharsets;

public class Main extends Activity {
 static final String HOST="appassets.androidplatform.net";
 static final String ROOT="https://"+HOST+"/";
 WebView web;
 ValueCallback<Uri[]> chooser;
 PermissionRequest pending;
 byte[] exportData;
 WebView printer;
 PrintJob job;
 static boolean own(Uri u){return "https".equals(u.getScheme()) && HOST.equals(u.getAuthority());}
 static void fit(View v){
   if(Build.VERSION.SDK_INT>=35) v.setOnApplyWindowInsetsListener((view,w)->{
     android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
     view.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
   });
 }
 void msg(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
 static String mime(String path){
   String ex=path.substring(path.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
   switch(ex){
    case "html": return "text/html";
    case "js": return "application/javascript";
    case "wasm":return "application/wasm";
    case "css":return "text/css";
    case "json":return "application/json";
    case "ico":return "image/x-icon";
    case "png":return "image/png";
    case "jpg":return "image/jpeg";
    case "gif":return "image/gif";
    case "pdf":return "application/pdf";
    default:return "application/octet-stream";
   }
 }
 static WebResourceResponse missing(){
   return new WebResourceResponse("text/plain","utf-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
 }
 class Local extends WebViewClient {
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
     Uri u=req.getUrl(); String p=u.getPath();
     if(!own(u)||p==null||!p.startsWith("/")||p.contains("..")||p.contains("\\")||p.indexOf(0)>=0)return missing();
     if(p.endsWith("/"))p+="index.html";
     try{
       InputStream in=getAssets().open("site"+p);
       String type=mime(p);
       Map<String,String> h=new HashMap<>();
       h.put("Cache-Control","no-store");
       h.put("Content-Length",String.valueOf(in.available()));
       String enc=type.startsWith("text/")||type.endsWith("javascript")||type.endsWith("json")?"utf-8":null;
       return new WebResourceResponse(type,enc,200,"OK",h,in);
     }catch(IOException e){return missing();}
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
     Uri u=req.getUrl();
     if(!own(u)){if(req.isForMainFrame())msg("离线版无法打开外部链接");return true;}
     if("/military/military-reference.pdf".equals(u.getPath())){
       int page=1;
       try{page=Integer.parseInt(u.getFragment().replace("page=",""));}catch(Exception ignored){}
       startActivity(new Intent(Main.this,Reference.class).putExtra("page",page));return true;
     }
     return false;
   }
 }
 @Override public void onCreate(Bundle saved){
   super.onCreate(saved);
   FrameLayout frame=new FrameLayout(this);fit(frame);
   web=new WebView(this);frame.addView(web);setContentView(frame);
   web.setBackgroundColor(Color.rgb(245,247,251));
   WebSettings s=web.getSettings();
   s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
   s.setAllowFileAccess(false);s.setAllowContentAccess(false);
   s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
   s.setSupportMultipleWindows(false);
   s.setCacheMode(WebSettings.LOAD_NO_CACHE);
   web.setWebViewClient(new Local());
   web.addJavascriptInterface(new Actions(),"Desk");
   web.setWebChromeClient(new WebChromeClient(){
     @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
       if(chooser!=null)chooser.onReceiveValue(null);
       chooser=cb;
       Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
       try{startActivityForResult(i,10);}catch(Exception e){cb.onReceiveValue(null);chooser=null;}
       return true;
     }
     @Override public void onPermissionRequest(PermissionRequest r){
       if(!own(r.getOrigin())||pending!=null||!Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)){
         r.deny();return;
       }
       if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED){
         r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
       }else{
         pending=r;requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO},11);
       }
     }
     @Override public void onPermissionRequestCanceled(PermissionRequest r){if(pending==r)pending=null;}
   });
   if(saved==null||web.restoreState(saved)==null)web.loadUrl(ROOT+"index.html");
 }
 @Override public void onRequestPermissionsResult(int code,String[] perms,int[] vals){
   super.onRequestPermissionsResult(code,perms,vals);
   if(code==11&&pending!=null){
     PermissionRequest r=pending;pending=null;
     if(vals.length>0&&vals[0]==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
     else r.deny();
   }
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
   super.onActivityResult(code,result,data);
   Uri u=result==RESULT_OK&&data!=null?data.getData():null;
   if(code==10&&chooser!=null){chooser.onReceiveValue(u==null?null:new Uri[]{u});chooser=null;}
   if(code==12){
     final byte[] buf=exportData;exportData=null;
     if(buf==null||u==null)return;
     new Thread(()->{
       try(OutputStream out=getContentResolver().openOutputStream(u,"wt")){
         out.write(buf);out.flush();
         runOnUiThread(()->msg("文件已保存"));
       }catch(Exception e){runOnUiThread(()->msg("文件保存失败"));}
     }).start();
   }
 }
 public final class Actions{
   @JavascriptInterface public void save(String name,String text){
     if(name==null||text==null||!name.matches("[^/\\\\]{1,120}\\.(txt|json)")||text.length()>10000000)return;
     runOnUiThread(()->{
       if(exportData!=null||isFinishing())return;
       exportData=text.getBytes(StandardCharsets.UTF_8);
       Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
          .setType(name.endsWith(".json")?"application/json":"text/plain").putExtra(Intent.EXTRA_TITLE,name);
       try{startActivityForResult(i,12);}catch(Exception e){exportData=null;msg("无法打开文件选择器");}
     });
   }
   @JavascriptInterface public void printPage(String html){
     if(html==null||html.length()>6000000)return;
     runOnUiThread(()->{
       if(isFinishing())return;
       if(html.isEmpty()){printView(web);return;}
       if(printer!=null)printer.destroy();
       printer=new WebView(Main.this);
       printer.getSettings().setAllowFileAccess(false);
       printer.getSettings().setAllowContentAccess(false);
       printer.setWebViewClient(new Local(){
         public void onPageFinished(WebView v,String url){if(v==printer)printView(v);}
       });
       printer.loadDataWithBaseURL(ROOT,html,"text/html","UTF-8",null);
     });
   }
 }
 void printView(WebView view){
   try{
     PrintManager pm=(PrintManager)getSystemService(PRINT_SERVICE);
     job=pm.print("备考试卷",view.createPrintDocumentAdapter("备考试卷"),new PrintAttributes.Builder().build());
   }catch(Exception e){msg("当前系统不支持打印");}
 }
 @Override public void onBackPressed(){
   web.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');if(d){var x=d.querySelector('.dismiss');if(x && d.classList.contains('course-group'))x.click();else d.close();return true}var b=document.querySelector('.course-switch[aria-expanded=true]');if(b){b.click();return true}return false})()",v->{
     if("true".equals(v))return;
     if(web.canGoBack())web.goBack();else finish();
   });
 }
 @Override protected void onSaveInstanceState(Bundle b){web.saveState(b);super.onSaveInstanceState(b);}
 @Override protected void onPause(){web.onPause();super.onPause();}
 @Override protected void onResume(){super.onResume();web.onResume();}
 @Override protected void onDestroy(){
   if(chooser!=null)chooser.onReceiveValue(null);
   if(printer!=null)printer.destroy();
   web.destroy();super.onDestroy();
 }
}

