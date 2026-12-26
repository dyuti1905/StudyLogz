// Minimal CoreBluetooth declarations for the SDK-free cross-build.
// All central and peripheral delegate callbacks run on the main queue.
@interface NSString (BluetoothUTF8)
- (NSData*)dataUsingEncoding:(NSUInteger)encoding;
- (instancetype)initWithData:(NSData*)data encoding:(NSUInteger)encoding;
+ (instancetype)stringWithFormat:(NSString*)format, ...;
@end
@interface NSArray (BluetoothFilter)
+ (instancetype)arrayWithObject:(id)obj;
@end
@interface CBUUID:NSObject
+ (instancetype)UUIDWithString:(NSString*)uuid;
@end
@interface CBCentralManager:NSObject
- (instancetype)initWithDelegate:(id)delegate queue:(dispatch_queue_t)queue;
- (void)setDelegate:(id)d;
- (NSInteger)state;
- (void)scanForPeripheralsWithServices:(NSArray*)services options:(id)options;
- (void)stopScan;
- (void)connectPeripheral:(id)peer options:(id)options;
- (void)cancelPeripheralConnection:(id)peer;
@end
@interface CBCharacteristic:NSObject
- (NSData*)value;
@end
@interface CBService:NSObject
- (NSArray*)characteristics;
@end
@interface CBPeripheral:NSObject
- (void)setDelegate:(id)d;
- (NSArray*)services;
- (void)discoverServices:(NSArray*)services;
- (void)discoverCharacteristics:(NSArray*)chars forService:(CBService*)service;
- (NSUInteger)maximumWriteValueLengthForType:(NSInteger)type;
- (void)writeValue:(NSData*)value forCharacteristic:(CBCharacteristic*)pipe type:(NSInteger)type;
- (void)readValueForCharacteristic:(CBCharacteristic*)pipe;
@end

@interface StudyCentral:NSObject {
 CBCentralManager *central;
 CBPeripheral *phone;
 CBCharacteristic *pipe;
 Reply pending;
 NSString *failure;
}
@end
@implementation StudyCentral
- (void)finish:(NSString*)value error:(NSString*)error {
 Reply callback=pending;
 pending=nil;
 if(callback)callback(value,error);
}
- (void)stop:(NSString*)reason {
 failure=reason;
 [central setDelegate:nil];
 [phone setDelegate:nil];
 if([central state]==5) {
   [central stopScan];
   if(phone)[central cancelPeripheralConnection:phone];
 }
 central=nil; phone=nil; pipe=nil;
 [self finish:nil error:reason];
}
- (void)command:(NSString*)key value:(NSString*)value reply:(Reply)reply {
 if([key isEqualToString:@"stop"]){[self stop:@"Cancelled."];reply(@"ok",nil);return;}
 if([key isEqualToString:@"start"]){
   [self stop:@"Restarted."];
   failure=nil;
   pending=reply;
   central=[[CBCentralManager alloc] initWithDelegate:self queue:NULL];
   return;
 }
 if(!pipe || pending){reply(nil,failure?:@"No Bluetooth link. Try again.");return;}
 pending=reply;
 if([key isEqualToString:@"read"])[phone readValueForCharacteristic:pipe];
 else if([key isEqualToString:@"write"])[phone writeValue:[value dataUsingEncoding:4] forCharacteristic:pipe type:0];
 else [self stop:@"Invalid sync command."];
}
- (void)centralManagerDidUpdateState:(CBCentralManager*)manager {
 if(manager!=central)return;
 switch([manager state]){
   case 0: return;
   case 1: if(phone)[self stop:@"Bluetooth reset. Try again."];return;
   case 5:
     if(!phone)[central scanForPeripheralsWithServices:[NSArray arrayWithObject:[CBUUID UUIDWithString:@"6dc2d2e5-adb9-40f2-9de7-87d0bc60f207"]] options:nil];
     return;
   case 3: [self stop:@"Allow Bluetooth for StudyLogz in Privacy & Security."];return;
   default: [self stop:@"Turn on Bluetooth and try again."];
 }
}
- (void)centralManager:(CBCentralManager*)manager didDiscoverPeripheral:(CBPeripheral*)peer advertisementData:(id)info RSSI:(id)rssi {
 if(manager!=central||phone)return;
 [central stopScan];phone=peer;
 [central connectPeripheral:peer options:nil];
}
- (void)centralManager:(CBCentralManager*)manager didConnectPeripheral:(CBPeripheral*)peer {
 if(peer!=phone||manager!=central)return;
 [phone setDelegate:self];
 [peer discoverServices:[NSArray arrayWithObject:[CBUUID UUIDWithString:@"6dc2d2e5-adb9-40f2-9de7-87d0bc60f207"]]];
}
- (void)centralManager:(CBCentralManager*)manager didFailToConnectPeripheral:(CBPeripheral*)peer error:(id)err {
 if(manager==central && peer==phone)[self stop:@"Could not connect. Keep both devices nearby."];
}
- (void)centralManager:(CBCentralManager*)manager didDisconnectPeripheral:(CBPeripheral*)peer error:(id)err {
 if(manager==central && peer==phone)[self stop:@"Phone disconnected. Please sync again."];
}
- (void)peripheral:(CBPeripheral*)peer didDiscoverServices:(id)error {
 if(peer!=phone)return;
 if(error||![peer.services count]){[self stop:@"Could not find StudyLogz on this phone."];return;}
 [peer discoverCharacteristics:[NSArray arrayWithObject:[CBUUID UUIDWithString:@"17e144b0-bcac-44e3-b17d-7a8cc7010445"]]
                   forService:[peer.services objectAtIndex:0]];
}
- (void)peripheral:(CBPeripheral*)peer didDiscoverCharacteristicsForService:(CBService*)service error:(id)error {
 if(peer!=phone)return;
 if(error||![service.characteristics count]){[self stop:@"StudyLogz sync is unavailable."];return;}
 pipe=[service.characteristics objectAtIndex:0];
 // Limit writes to a single ATT packet even though writes use acknowledgements.
 [self finish:[NSString stringWithFormat:@"%lu",(unsigned long)[peer maximumWriteValueLengthForType:1]] error:nil];
}
- (void)peripheral:(CBPeripheral*)peer didWriteValueForCharacteristic:(CBCharacteristic*)characteristic error:(id)error {
 if(peer!=phone || characteristic!=pipe)return;
 if(error)[self stop:@"Write failed. Check Bluetooth pairing and retry."];
 else [self finish:@"ok" error:nil];
}
- (void)peripheral:(CBPeripheral*)peer didUpdateValueForCharacteristic:(CBCharacteristic*)characteristic error:(id)error {
 if(peer!=phone || characteristic!=pipe)return;
 NSString *data=error||!characteristic.value?nil:[[NSString alloc] initWithData:characteristic.value encoding:4];
 if(!data)[self stop:@"Could not read from phone. Please retry."];
 else [self finish:data error:nil];
}
@end
static StudyCentral *bluetooth;
