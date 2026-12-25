#include <objc/NSObject.h>
#include <objc/objc.h>
#include <dispatch/dispatch.h>
#include <string.h>
#include <stdlib.h>
typedef struct { double x,y; } NSPoint;
typedef struct { double width,height; } NSSize;
typedef struct { NSPoint origin; NSSize size; } NSRect;
@class NSURL,NSArray,NSData,NSString,NSMenu, NSMenuItem, WKWebView, WKWebViewConfiguration;
extern NSString *NSHomeDirectory(void);
@interface NSString:NSObject
- (BOOL)isEqualToString:(NSString*)s;
- (NSString*)stringByAppendingPathComponent:(NSString*)s;
- (NSString*)stringByAppendingString:(NSString*)s;
- (const char*)UTF8String;
+ (instancetype)stringWithContentsOfFile:(NSString*)p encoding:(NSUInteger)enc error:(id*)err;
+ (instancetype)stringWithContentsOfURL:(NSURL*)url encoding:(NSUInteger)enc error:(id*)err;
- (BOOL)writeToFile:(NSString*)p atomically:(BOOL)a encoding:(NSUInteger)enc error:(id*)err;
@end
@interface NSArray:NSObject
- (NSUInteger)count;
- (id)objectAtIndex:(NSUInteger)idx;
@end
@interface NSFileManager:NSObject
+ (instancetype)defaultManager;
- (BOOL)createDirectoryAtPath:(NSString*)path withIntermediateDirectories:(BOOL)inter attributes:(id)attributes error:(id*)err;
- (BOOL)fileExistsAtPath:(NSString*)path;
- (BOOL)removeItemAtPath:(NSString*)path error:(id*)err;
@end
@interface NSURL:NSObject
+ (instancetype)URLWithString:(NSString*)str;
+ (instancetype)fileURLWithPath:(NSString*)path;
- (BOOL)isFileURL;
- (NSString*)path;
@end
@interface NSData:NSObject
- (instancetype)initWithBase64EncodedString:(NSString*)str options:(NSUInteger)opts;
- (BOOL)writeToURL:(NSURL*)url atomically:(BOOL)flag;
@end
@interface NSBundle:NSObject
+ (instancetype)mainBundle;
- (NSString*)resourcePath;
@end
@interface NSApplication:NSObject
+ (instancetype)sharedApplication;
- (BOOL)setActivationPolicy:(NSInteger)policy;
- (void)setMainMenu:(NSMenu*)menu;
- (void)setDelegate:(id)delegate;
- (void)activateIgnoringOtherApps:(BOOL)flag;
- (void)run;
@end
@interface NSWindow:NSObject
- (instancetype)initWithContentRect:(NSRect)rect styleMask:(NSUInteger)mask backing:(NSUInteger)b defer:(BOOL)d;
- (void)setTitle:(NSString*)title;
- (void)setContentView:(id)view;
- (void)setContentMinSize:(NSSize)size;
- (void)center;
- (void)makeKeyAndOrderFront:(id)from;
- (void)setReleasedWhenClosed:(BOOL)flag;
@end
@interface NSMenu:NSObject
- (instancetype)initWithTitle:(NSString*)title;
- (NSMenuItem*)addItemWithTitle:(NSString*)t action:(SEL)action keyEquivalent:(NSString*)key;
@end
@interface NSMenuItem:NSObject
- (void)setSubmenu:(NSMenu*)m;
@end
@interface NSSavePanel:NSObject
+ (instancetype)savePanel;
- (void)setNameFieldStringValue:(NSString*)s;
- (NSInteger)runModal;
- (NSURL*)URL;
@end
@interface NSOpenPanel:NSSavePanel
+ (instancetype)openPanel;
- (void)setAllowsMultipleSelection:(BOOL)b;
- (NSArray*)URLs;
@end
@interface WKContentWorld:NSObject
+ (instancetype)pageWorld;
@end
@interface WKUserContentController:NSObject
- (void)addScriptMessageHandlerWithReply:(id)handler contentWorld:(WKContentWorld*)world name:(NSString*)name;
@end
@interface WKWebViewConfiguration:NSObject
- (WKUserContentController*)userContentController;
- (void)setMediaTypesRequiringUserActionForPlayback:(NSUInteger)t;
@end
@interface WKWebView:NSObject
- (instancetype)initWithFrame:(NSRect)r configuration:(WKWebViewConfiguration*)config;
- (void)setUIDelegate:(id)d;
- (void)setNavigationDelegate:(id)d;
- (id)loadFileURL:(NSURL*)file allowingReadAccessToURL:(NSURL*)url;
@end
@interface WKScriptMessage:NSObject
- (id)body;
@end
@interface NSURLRequest:NSObject
- (NSURL*)URL;
@end
@interface WKNavigationAction:NSObject
- (NSURLRequest*)request;
@end
