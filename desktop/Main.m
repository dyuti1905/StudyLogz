#import "Cocoa.h"

static NSString *entry, *folder;
static NSWindow *window;
static WKWebView *web;
static NSString *feed=@"https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics";
typedef void (^Reply)(id,NSString*);
#import "Bluetooth.h"
#import "Updates.h"
static NSMenu *submenu(NSMenu *bar, NSString *title) {
 NSMenu *sub=[[NSMenu alloc] initWithTitle:title];
 [[bar addItemWithTitle:title action:NULL keyEquivalent:@""] setSubmenu:sub];
 return sub;
}
static void menus(NSApplication *app) {
 NSMenu *bar=[[NSMenu alloc] initWithTitle:@""];
 NSMenu *m=submenu(bar,@"StudyLogz");
 [m addItemWithTitle:@"About StudyLogz" action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
 [m addItemWithTitle:@"Hide StudyLogz" action:@selector(hide:) keyEquivalent:@"h"];
 [m addItemWithTitle:@"Quit StudyLogz" action:@selector(terminate:) keyEquivalent:@"q"];
 m=submenu(bar,@"Edit");
 [m addItemWithTitle:@"Undo" action:@selector(undo:) keyEquivalent:@"z"];
 [m addItemWithTitle:@"Redo" action:@selector(redo:) keyEquivalent:@"Z"];
 [m addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
 [m addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
 [m addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
 [m addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
 m=submenu(bar,@"Window");
 [m addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
 [m addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
 [app setMainMenu:bar];
}
static BOOL validKey(NSString *key){
 if([key isEqualToString:@"studylogz"]||[key isEqualToString:@"festivals"]||[key isEqualToString:@"updates"])return YES;
 const char *k=[key UTF8String];
 return (strncmp(k,"img-",4)==0||strncmp(k,"ink-",4)==0)&&strlen(k)>7&&strlen(k)<70&&strspn(k+4,"0123456789abcdef-")==strlen(k)-4;
}
@interface Controller:NSObject
@end
@implementation Controller
- (void)applicationDidFinishLaunching:(id)notification {
 [[UNUserNotificationCenter currentNotificationCenter] setDelegate:self];
 folder=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/StudyLogz"];
 [[NSFileManager defaultManager] createDirectoryAtPath:folder withIntermediateDirectories:YES attributes:nil error:NULL];
 entry=[[[NSBundle mainBundle] resourcePath] stringByAppendingPathComponent:@"StudyLogz.html"];
 NSRect rect={{0,0},{1160,780}};
 window=[[NSWindow alloc] initWithContentRect:rect styleMask:15 backing:2 defer:NO];
 [window setReleasedWhenClosed:NO];[window setContentMinSize:(NSSize){450,520}];
 [window setTitle:@"StudyLogz"];
 WKWebViewConfiguration *config=[WKWebViewConfiguration new];
 [config setMediaTypesRequiringUserActionForPlayback:0];
 [[config userContentController] addScriptMessageHandlerWithReply:self contentWorld:[WKContentWorld pageWorld] name:@"studylogz"];
 web=[[WKWebView alloc] initWithFrame:rect configuration:config];
 [web setUIDelegate:self];[web setNavigationDelegate:self];
 [window setContentView:web];[window center];
 NSURL *file=[NSURL fileURLWithPath:entry];
 [web loadFileURL:file allowingReadAccessToURL:file];
 [window makeKeyAndOrderFront:nil];[[NSApplication sharedApplication] activateIgnoringOtherApps:YES];
}
- (void)userNotificationCenter:(id)center willPresentNotification:(id)note withCompletionHandler:(void (^)(NSUInteger))done {
 done(8|16); // Notification list and banner, silent during study.
}
- (void)userNotificationCenter:(id)center didReceiveNotificationResponse:(id)response withCompletionHandler:(void (^)(void))done {
 dispatch_async(dispatch_get_main_queue(),^{
   pendingNotes=YES;
   [window makeKeyAndOrderFront:nil];
   [[NSApplication sharedApplication] activateIgnoringOtherApps:YES];
   [web evaluateJavaScript:@"window.onReleaseNotification?.()" completionHandler:nil];
   done();
 });
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication*)app {return YES;}
- (void)webView:(WKWebView*)w decidePolicyForNavigationAction:(WKNavigationAction*)action decisionHandler:(void (^)(NSInteger))handler {
 NSURL *url=[[action request] URL];
 handler([url isFileURL]&&[[url path] isEqualToString:entry]?1:0);
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView*)w {
 [bluetooth stop:@"Window closed."];
 NSURL *file=[NSURL fileURLWithPath:entry];[w loadFileURL:file allowingReadAccessToURL:file];
}
- (void)webView:(WKWebView*)w runOpenPanelWithParameters:(id)params initiatedByFrame:(id)frame completionHandler:(void (^)(NSArray*))done {
 NSOpenPanel *panel=[NSOpenPanel openPanel];[panel setAllowsMultipleSelection:NO];
 done([panel runModal]==1?[panel URLs]:nil);
}
- (void)userContentController:(WKUserContentController*)sender didReceiveScriptMessage:(WKScriptMessage*)message replyHandler:(Reply)reply {
 NSArray *args=[message body];
 if(![args isKindOfClass:[NSArray class]]||[args count]!=3){reply(nil,@"Invalid arguments");return;}
 NSString *op=[args objectAtIndex:0],*key=[args objectAtIndex:1],*value=[args objectAtIndex:2];
 if(![op isKindOfClass:[NSString class]]||![key isKindOfClass:[NSString class]]||![value isKindOfClass:[NSString class]]){reply(nil,@"Invalid request");return;}
 if([op isEqualToString:@"releases"]||strncmp([op UTF8String],"update",6)==0){
   releaseCommand(op,key,value,reply);return;
 }
 if([op isEqualToString:@"bluetooth"]){
   if(!bluetooth)bluetooth=[StudyCentral new];
   [bluetooth command:key value:value reply:reply];return;
 }
 if([op isEqualToString:@"calendar"]){
   dispatch_async(dispatch_get_global_queue(0,0),^{
     @autoreleasepool {
       NSString *body=[NSString stringWithContentsOfURL:[NSURL URLWithString:feed] encoding:4 error:NULL];
       dispatch_async(dispatch_get_main_queue(),^{reply(body,body?nil:@"Offline");});
     }
   });return;
 }
 if([op isEqualToString:@"export"]){
   NSSavePanel *save=[NSSavePanel savePanel];
   const char *name=[key UTF8String];
   if(strspn(name,"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-")!=strlen(name)){reply(nil,@"Invalid name");return;}
   [save setNameFieldStringValue:key];
   if([save runModal]!=1){reply(@"cancelled",nil);return;}
   NSData *data=[[NSData alloc] initWithBase64EncodedString:value options:0];
   if([data writeToURL:[save URL] atomically:YES])reply(@"saved",nil);else reply(nil,@"Cannot export");
   return;
 }
 if(!validKey(key)){reply(nil,@"Invalid key");return;}
 NSString *path=[folder stringByAppendingPathComponent:key];
 NSFileManager *manager=[NSFileManager defaultManager];
 if([op isEqualToString:@"read"]){
   if(![manager fileExistsAtPath:path]){reply(@"",nil);return;}
   NSString *str=[NSString stringWithContentsOfFile:path encoding:4 error:NULL];reply(str,str?nil:@"Cannot read");return;
 }
 if([op isEqualToString:@"write"]&&[value writeToFile:path atomically:YES encoding:4 error:NULL]){reply(@"ok",nil);return;}
 if([op isEqualToString:@"erase"]&&(![manager fileExistsAtPath:path]||[manager removeItemAtPath:path error:NULL])){reply(@"ok",nil);return;}
 reply(nil,@"Device storage failed");
}
@end
static Controller *controller;
int main(void) {
 @autoreleasepool {
   NSApplication *app=[NSApplication sharedApplication];
   [app setActivationPolicy:0];
   controller=[Controller new];[app setDelegate:controller];
   menus(app);[app run];
 }
 return 0;
}
