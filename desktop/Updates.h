// Minimal Foundation, AppKit and UserNotifications surface for both builds.
@interface NSData (UpdateData)
- (NSUInteger)length;
@end
@interface NSURL (UpdateURL)
- (NSString*)absoluteString;
@end
@interface NSURLRequest (UpdateRequest)
+ (instancetype)requestWithURL:(NSURL*)url cachePolicy:(NSUInteger)policy timeoutInterval:(double)seconds;
@end
@interface NSHTTPURLResponse:NSObject
- (NSInteger)statusCode;
- (NSURL*)URL;
@end
@interface NSURLSessionDataTask:NSObject
- (void)resume;
@end
@interface NSURLSession:NSObject
+ (instancetype)sharedSession;
- (NSURLSessionDataTask*)dataTaskWithRequest:(NSURLRequest*)request completionHandler:(void (^)(NSData*,NSHTTPURLResponse*,id))done;
@end
@interface NSWorkspace:NSObject
+ (instancetype)sharedWorkspace;
- (BOOL)openURL:(NSURL*)url;
@end
@interface WKWebView (UpdateAction)
- (void)evaluateJavaScript:(NSString*)script completionHandler:(void (^)(id,id))done;
@end
@interface UNMutableNotificationContent:NSObject
- (void)setTitle:(NSString*)title;
- (void)setBody:(NSString*)body;
@end
@interface UNNotificationRequest:NSObject
+ (instancetype)requestWithIdentifier:(NSString*)name content:(id)content trigger:(id)trigger;
@end
@interface UNUserNotificationCenter:NSObject
+ (instancetype)currentNotificationCenter;
- (void)setDelegate:(id)d;
- (void)requestAuthorizationWithOptions:(NSUInteger)opts completionHandler:(void (^)(BOOL,id))done;
- (void)addNotificationRequest:(UNNotificationRequest*)request withCompletionHandler:(void (^)(id))done;
- (void)removeAllDeliveredNotifications;
@end
static BOOL pendingNotes;
static NSString *releaseRoot=@"https://dyuti1905.github.io/StudyLogz/";
static void releaseCommand(NSString *op, NSString *key, NSString *value, Reply reply) {
 if([op isEqualToString:@"releases"]){
   NSString *source=[releaseRoot stringByAppendingString:@"updates.json"];
   NSURLRequest *request=[NSURLRequest requestWithURL:[NSURL URLWithString:source] cachePolicy:1 timeoutInterval:12];
   [[[NSURLSession sharedSession] dataTaskWithRequest:request completionHandler:^(NSData *data,NSHTTPURLResponse *response,id error){
     NSString *text=nil;
     if(!error && [response statusCode]==200 && [[[response URL] absoluteString] isEqualToString:source] && [data length]<=65536)
       text=[[NSString alloc] initWithData:data encoding:4];
     dispatch_async(dispatch_get_main_queue(),^{reply(text,text?nil:@"Update service unavailable");});
   }] resume];
   return;
 }
 if([op isEqualToString:@"updateTap"]){
   reply(pendingNotes?@"open":@"",nil);pendingNotes=NO;return;
 }
 if([op isEqualToString:@"updateAlerts"]){
   UNUserNotificationCenter *center=[UNUserNotificationCenter currentNotificationCenter];
   if([key isEqualToString:@"on"]){
     [center requestAuthorizationWithOptions:4 completionHandler:^(BOOL allowed,id error){
       dispatch_async(dispatch_get_main_queue(),^{reply(allowed?@"on":@"denied",nil);});
     }];
   }else{
     [center removeAllDeliveredNotifications];reply(@"off",nil);
   }
   return;
 }
 const char *v=[key UTF8String];
 if(!v||strlen(v)<3||strlen(v)>14||strspn(v,"0123456789.")!=strlen(v)){
   reply(nil,@"Invalid version");return;
 }
 if([op isEqualToString:@"updateOpen"]){
   NSString *url=[NSString stringWithFormat:@"%@downloads/v%@/StudyLogz-%@-Mac.zip",releaseRoot,key,key];
   BOOL ok=[[NSWorkspace sharedWorkspace] openURL:[NSURL URLWithString:url]];
   reply(ok?@"ok":nil,ok?nil:@"Cannot open download");return;
 }
 if([op isEqualToString:@"updateNotify"]){
   UNMutableNotificationContent *content=[UNMutableNotificationContent new];
   [content setTitle:[NSString stringWithFormat:@"StudyLogz %@ is available",key]];
   [content setBody:value];
   UNNotificationRequest *note=[UNNotificationRequest requestWithIdentifier:@"StudyLogzRelease" content:content trigger:nil];
   [[UNUserNotificationCenter currentNotificationCenter] addNotificationRequest:note withCompletionHandler:^(id error){
     dispatch_async(dispatch_get_main_queue(),^{reply(error?@"denied":@"ok",nil);});
   }];return;
 }
 reply(nil,@"Unknown update command");
}
