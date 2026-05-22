#import <React/RCTEventEmitter.h>
#import <React/RCTBridgeModule.h>

@interface VideoEventEmitter : RCTEventEmitter <RCTBridgeModule>
+ (instancetype)shared;
@end
