$ErrorActionPreference='Stop'
$env:JAVA_HOME='C:\Program Files\Android\openjdk\jdk-21.0.8'
$jdk="$env:JAVA_HOME\bin"
$sdk='C:\Program Files (x86)\Android\android-sdk'
$bt="$sdk\build-tools\36.0.0"
$jar="$sdk\platforms\android-35\android.jar"
function Confirm-BuildStep {if($LASTEXITCODE -ne 0){throw "build step failed: $LASTEXITCODE"}}
& "$bt/aapt2.exe" compile --dir res -o resources.zip
Confirm-BuildStep
& "$bt/aapt2.exe" link -I $jar --manifest AndroidManifest.xml -o base.apk resources.zip
Confirm-BuildStep
& "$jdk/javac.exe" -encoding UTF-8 --release 8 -cp $jar -d classes Main.java Reference.java
Confirm-BuildStep
& "$jdk/jar.exe" cf code.jar -C classes .
Confirm-BuildStep
& "$jdk/java.exe" -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $jar --output dex code.jar
Confirm-BuildStep
uv run --offline python pack.py
Confirm-BuildStep
& "$bt/zipalign.exe" -f -p 4 unsigned.apk aligned.apk
Confirm-BuildStep
if(!(Test-Path 'local-signing.p12')){
 $pass=[byte[]]::new(32)
 [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($pass)
 [IO.File]::WriteAllText("$pwd/signing.pass",[Convert]::ToBase64String($pass))
 & "$jdk/keytool.exe" -genkeypair -keystore local-signing.p12 -storetype PKCS12 -storepass:file signing.pass -alias examdesk -keyalg RSA -keysize 3072 -validity 10950 -dname "CN=Offline Study Desk"
 Confirm-BuildStep
}
$out='../../outputs/StudyDesk-1.4.apk'
& "$jdk/java.exe" -jar "$bt/lib/apksigner.jar" sign --v4-signing-enabled false --ks local-signing.p12 --ks-pass file:signing.pass --out $out aligned.apk
Confirm-BuildStep
& "$jdk/java.exe" -jar "$bt/lib/apksigner.jar" verify --verbose $out
Confirm-BuildStep
& "$bt/zipalign.exe" -c 4 $out
Confirm-BuildStep
& "$bt/aapt.exe" dump badging $out | Select-String 'package:|sdkVersion|uses-permission|application-label:|launchable-activity'
Get-Item $out|Select-Object Length


