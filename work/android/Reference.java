package local.study.examdesk;
import android.app.Activity;
import android.os.*;
import android.graphics.*;
import android.graphics.pdf.PdfRenderer;
import android.widget.*;
import android.view.*;
import java.io.*;
import java.util.concurrent.*;

public class Reference extends Activity {
 final ExecutorService worker=Executors.newSingleThreadExecutor();
 PdfRenderer pdf;
 ImageView img;
 TextView label;
 Button prev,next;
 int page,count;
 volatile int serial;
 int dp(int n){return (int)(getResources().getDisplayMetrics().density*n);}
 Button button(String text){
   Button b=new Button(this);b.setText(text);b.setTextSize(13);b.setMinWidth(0);b.setMinimumWidth(0);return b;
 }
 public void onCreate(Bundle b){
   super.onCreate(b);
   LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);Main.fit(box);
   LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);
   Button back=button("返回");prev=button("上一页");next=button("下一页");
   label=new TextView(this);label.setGravity(Gravity.CENTER);label.setText("正在加载");
   bar.addView(back);bar.addView(label,new LinearLayout.LayoutParams(0,-2,1));bar.addView(prev);bar.addView(next);
   box.addView(bar);
   ScrollView scroll=new ScrollView(this); HorizontalScrollView h=new HorizontalScrollView(this);
   img=new ImageView(this);img.setAdjustViewBounds(true);
   h.addView(img);scroll.addView(h);box.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));setContentView(box);
   prev.setEnabled(false);next.setEnabled(false);
   back.setOnClickListener(v->finish());
   prev.setOnClickListener(v->showPage(page-1));
   next.setOnClickListener(v->showPage(page+1));
   img.setOnClickListener(v->{
     int w=scroll.getWidth();
     img.getLayoutParams().width=img.getWidth()>w?w:w*2;img.requestLayout();
   });
   page=b==null?getIntent().getIntExtra("page",1):b.getInt("page",1);
   worker.execute(()->{
     try{
       File f=new File(getCacheDir(),"reference.pdf");
       try(InputStream in=getAssets().open("site/military/military-reference.pdf");OutputStream out=new FileOutputStream(f)){
         byte[] buf=new byte[32768];int n;while((n=in.read(buf))>0)out.write(buf,0,n);
       }
       pdf=new PdfRenderer(ParcelFileDescriptor.open(f,ParcelFileDescriptor.MODE_READ_ONLY));
       count=pdf.getPageCount();
       runOnUiThread(()->{if(!isDestroyed())showPage(page);});
     }catch(Exception e){runOnUiThread(()->label.setText("打开失败"));}
   });
 }
 void showPage(int target){
   final int n=Math.max(1,Math.min(count,target));page=n;
   final int token=++serial;
   label.setText(n+" / "+count);prev.setEnabled(n>1);next.setEnabled(n<count);
   worker.execute(()->{
     if(token!=serial)return;
     try(PdfRenderer.Page p=pdf.openPage(n-1)){
       int width=1600;
       Bitmap bmp=Bitmap.createBitmap(width,width*p.getHeight()/p.getWidth(),Bitmap.Config.ARGB_8888);
       bmp.eraseColor(Color.WHITE);p.render(bmp,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
       runOnUiThread(()->{
          if(token!=serial||isDestroyed()){bmp.recycle();return;}
          img.setImageBitmap(bmp);img.getLayoutParams().width=getResources().getDisplayMetrics().widthPixels;img.requestLayout();
          ((HorizontalScrollView)img.getParent()).scrollTo(0,0);
          ((ScrollView)img.getParent().getParent()).scrollTo(0,0);
       });
     }catch(Exception e){runOnUiThread(()->label.setText("加载失败"));}
   });
 }
 protected void onSaveInstanceState(Bundle b){b.putInt("page",page);super.onSaveInstanceState(b);}
 protected void onDestroy(){serial++;worker.execute(()->{if(pdf!=null)pdf.close();});worker.shutdown();super.onDestroy();}
}
