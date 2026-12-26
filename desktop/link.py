from pathlib import Path
Path('build/lib').mkdir(parents=True,exist_ok=True)
def stub(lib,classes='',exports='',version='C'):
 url='/usr/lib/libobjc.A.dylib' if lib=='objc' else f'/System/Library/Frameworks/{lib}.framework/Versions/{version}/{lib}'
 s=f"""--- !tapi-tbd
tbd-version: 4
targets: [ x86_64-macos, arm64-macos ]
install-name: '{url}'
exports:
  - targets: [ x86_64-macos, arm64-macos ]
"""
 if exports:s+='    symbols: [ '+', '.join(exports.split())+' ]\n'
 if classes:s+='    objc-classes: [ '+', '.join(classes.split())+' ]\n'
 Path('build/lib/lib'+lib+'.tbd').write_text(s+'...\n')
stub('objc','NSObject','__objc_empty_cache _objc_alloc _objc_alloc_init _objc_autoreleasePoolPop _objc_autoreleasePoolPush _objc_autoreleaseReturnValue _objc_msgSend _objc_release _objc_retain _objc_retainAutoreleasedReturnValue _objc_unsafeClaimAutoreleasedReturnValue _objc_storeStrong _objc_retainBlock')
stub('CoreFoundation','','___CFConstantStringClassReference','A')
stub('Foundation','NSArray NSBundle NSData NSFileManager NSString NSURL NSURLSession NSURLRequest','_NSHomeDirectory')
stub('AppKit','NSApplication NSMenu NSOpenPanel NSSavePanel NSWindow NSWorkspace')
stub('WebKit','WKContentWorld WKWebView WKWebViewConfiguration','','A')
stub('CoreBluetooth','CBCentralManager CBUUID','','A')
stub('UserNotifications','UNUserNotificationCenter UNMutableNotificationContent UNNotificationRequest','','A')
