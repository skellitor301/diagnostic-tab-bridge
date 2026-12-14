using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Collections.Generic;

class TabCheck {
 static readonly string local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
 static readonly string legacy=Path.Combine(local,"TCGDiagnosticTabs");
 static readonly string queue=Path.Combine(local,"DiagnosticTabBridge","v2");
 static readonly string oldFile=Path.Combine(legacy,"request.txt");
 static readonly object gate=new object();
 static readonly Dictionary<string,string> sent=new Dictionary<string,string>();
 static readonly UTF8Encoding utf8=new UTF8Encoding(false,true);
 static readonly Stream output=Console.OpenStandardOutput();
 static string last="";
 static bool Fresh(string path){
  var f=new FileInfo(path);
  if(!f.Exists||f.Length>200||(f.Attributes&FileAttributes.ReparsePoint)!=0)return false;
  double age=(DateTime.UtcNow-f.LastWriteTimeUtc).TotalSeconds;
  return age>=-1&&age<8;
 }
 static void Send(string line){
  var bytes=utf8.GetBytes("\""+line+"\"");
  output.Write(BitConverter.GetBytes(bytes.Length),0,4);
  output.Write(bytes,0,bytes.Length);output.Flush();
 }
 static void Poll(object state){
  if(!Monitor.TryEnter(gate))return;
  try{
   if(Fresh(oldFile)){
    string line=File.ReadAllText(oldFile);
    if(line!=last&&Regex.IsMatch(line,@"\A[a-f0-9]{32}:[A-F0-9]{64}:[A-F0-9]{64}\z")){
     Send(line);last=line;
    }
   }
   foreach(string id in new List<string>(sent.Keys))
    if(!Fresh(Path.Combine(queue,id+".req")))sent.Remove(id);
   foreach(string path in Directory.EnumerateFiles(queue,"*.req")){
    if(sent.Count>=64)break;
    string id=Path.GetFileNameWithoutExtension(path);
    if(!Regex.IsMatch(id,@"\A[a-f0-9]{32}\z")||sent.ContainsKey(id)||!Fresh(path)||File.Exists(Path.Combine(queue,id+".res")))continue;
    string line=File.ReadAllText(path);
    if(!Regex.IsMatch(line,@"\A"+id+@":(?:ping|(?:check|ensure):(?:exact|page):[A-F0-9]{64}:[A-F0-9]{64})\z"))continue;
    Send(line);sent[id]=line;
   }
  }catch(IOException){}catch(UnauthorizedAccessException){}catch(ArgumentException){}
  finally{Monitor.Exit(gate);}
 }
 static void Receive(string reply){
  if(Regex.IsMatch(reply,@"\A[a-f0-9]{32}:[01]:[01]\z")){
   if(last.StartsWith(reply.Substring(0,33),StringComparison.Ordinal)&&Fresh(oldFile)&&File.ReadAllText(oldFile)==last)
    File.WriteAllText(Path.Combine(legacy,"reply.txt"),reply,utf8);
   return;
  }
  if(!Regex.IsMatch(reply,@"\A[a-f0-9]{32}:(?:pong|open|missing|opened|pending|denied|blocked|unavailable)\z"))return;
  string id=reply.Substring(0,32),path=Path.Combine(queue,id+".req"),line;
  if(!sent.TryGetValue(id,out line)||!Fresh(path)||File.ReadAllText(path)!=line)return;
  string tmp=Path.Combine(queue,Guid.NewGuid().ToString("N")+".tmp");
  try{
   File.WriteAllText(tmp,reply,utf8);
   File.Move(tmp,Path.Combine(queue,id+".res"));
  }finally{File.Delete(tmp);}
 }
 static void Main(){
  Directory.CreateDirectory(queue);
  using(Timer timer=new Timer(Poll,null,0,200))
  using(BinaryReader input=new BinaryReader(Console.OpenStandardInput())){
   try{
    while(true){
     int n=input.ReadInt32();if(n<3||n>100)break;
     byte[] frame=input.ReadBytes(n);
     if(frame.Length!=n)break;
     if(frame[0]!=34||frame[n-1]!=34)continue;
     lock(gate){
      try{Receive(utf8.GetString(frame,1,n-2));}
      catch(IOException){}catch(UnauthorizedAccessException){}catch(ArgumentException){}
     }
    }
   }catch(IOException){}
  }
 }
}
